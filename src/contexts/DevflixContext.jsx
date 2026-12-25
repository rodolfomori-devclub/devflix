// src/contexts/DevflixContext.jsx
// CORREÇÃO: Aplica desbloqueio de materiais/banner no momento do render,
// sem escrever no Firebase. Isso evita que visitantes com relógio errado
// desbloqueem conteúdo para todo mundo.
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDevflixByPath, resolveHeaderButtons } from '../firebase/firebaseService';
import SupportBubble from '../components/SupportBubble';

const DevflixContext = createContext(undefined);

/**
 * Aplica desbloqueios agendados nos dados SEM escrever no Firebase.
 * Apenas modifica a cópia local para exibição.
 */
const applyScheduledUnlocks = (data) => {
  if (!data) return data;

  const now = new Date();
  let modified = false;

  // 1. Desbloquear banner se agendamento passou
  let bannerEnabled = data.bannerEnabled;
  let banner = data.banner;
  if (
    !bannerEnabled &&
    banner?.scheduledVisibility &&
    new Date(banner.scheduledVisibility) <= now
  ) {
    bannerEnabled = true;
    banner = { ...banner, scheduledVisibility: null };
    modified = true;
  }

  // 2. Desbloquear materiais com scheduledUnlock no passado
  let materials = data.materials;
  if (materials && materials.length > 0) {
    materials = materials.map(classMaterials => {
      if (!classMaterials?.items || classMaterials.items.length === 0) {
        return classMaterials;
      }

      let classModified = false;
      const updatedItems = classMaterials.items.map(item => {
        if (item.locked && item.scheduledUnlock && new Date(item.scheduledUnlock) <= now) {
          classModified = true;
          return { ...item, locked: false };
        }
        return item;
      });

      if (classModified) {
        modified = true;
        return { ...classMaterials, items: updatedItems };
      }
      return classMaterials;
    });
  }

  // 3. Ativar links do header com scheduledVisibility no passado
  let headerLinks = data.headerLinks;
  if (headerLinks && headerLinks.length > 0) {
    headerLinks = headerLinks.map(link => {
      if (!link.visible && link.scheduledVisibility && new Date(link.scheduledVisibility) <= now) {
        modified = true;
        return { ...link, visible: true };
      }
      return link;
    });
  }

  if (!modified) return data;

  return { ...data, bannerEnabled, banner, materials, headerLinks };
};

// Provider component
export const DevflixProvider = ({ children, preview = false }) => {
  const { path: slug } = useParams();
  const path = preview ? 'previa/' + slug : slug;
  const navigate = useNavigate();
  const [currentDevflix, setCurrentDevflix] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bannerVisible, setBannerVisible] = useState(true);
  const [countdownVisible, setCountdownVisible] = useState(false);
  const [dataInitialized, setDataInitialized] = useState(false);
  const [headerButtonsConfig, setHeaderButtonsConfig] = useState(null);

  // Load data
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      if (dataInitialized || !path) return;

      try {
        setIsLoading(true);
        setError(null);
        setBannerVisible(true);

        // Só exibir a turma depois de conferir a publicação. A cópia antiga
        // em sessionStorage podia mostrar o conteúdo mesmo após despublicar.
        const freshData = preview
          ? (await import('../series/preview')).previewEdition(slug)
          : await getDevflixByPath(path);
        if (!isMounted) return;

        if (!freshData || freshData.isPublished === false) {
          const message = freshData ? 'Esta turma não está disponível no momento.' : 'Turma não encontrada.';
          navigate('/error?message=' + encodeURIComponent(message) + '&code=' + (freshData ? 403 : 404), { replace: true });
          return;
        }

        setCurrentDevflix(applyScheduledUnlocks(freshData));
        setHeaderButtonsConfig(resolveHeaderButtons(freshData.headerButtonsConfig));
        setDataInitialized(true);
      } catch (err) {
        console.error('Error loading DevFlix data:', err);
        if (isMounted) {
          navigate(`/error?message=${encodeURIComponent('Não foi possível carregar os dados.')}&code=500`);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchData();

    const scheduleCheckInterval = setInterval(() => {
      setCurrentDevflix(applyScheduledUnlocks);
    }, 30000);

    return () => {
      isMounted = false;
      clearInterval(scheduleCheckInterval);
    };
  }, [path, slug, preview, navigate, dataInitialized]);

  const toggleBannerVisibility = useCallback((visible) => {
    setBannerVisible(visible);
  }, []);

  const setCountdownBannerVisible = useCallback((visible) => {
    setCountdownVisible(visible);
  }, []);

  const value = useMemo(() => ({
    currentDevflix,
    isLoading,
    error,
    banner: currentDevflix?.banner,
    bannerEnabled: currentDevflix?.bannerEnabled,
    bannerVisible,
    toggleBannerVisibility,
    countdownVisible,
    setCountdownBannerVisible,
    classes: currentDevflix?.classes || [],
    materials: currentDevflix?.materials || [],
    headerButtonsConfig,
    path
  }), [
    currentDevflix,
    isLoading,
    error,
    bannerVisible,
    toggleBannerVisibility,
    countdownVisible,
    setCountdownBannerVisible,
    headerButtonsConfig,
    path
  ]);

  return (
    <DevflixContext.Provider value={value}>
      {currentDevflix && currentDevflix.theme !== 'series-2027' && <SupportBubble />}
      {children}
    </DevflixContext.Provider>
  );
};

export const useDevflix = () => {
  const context = useContext(DevflixContext);
  if (context === undefined) {
    throw new Error('useDevflix must be used within a DevflixProvider');
  }
  return context;
};
