// src/admin/components/DevflixEditor.jsx
import { useState } from 'react';
import { useAdmin } from '../contexts/AdminContext';
import DevflixCard from './DevflixCard';

import { fromBrasilia, seriesDefaults, toBrasilia } from '../../series/schedule';

// As datas do painel são sempre de Brasília, inclusive para quem opera fora do Brasil.
const calculateClassDates = (aula1Date) => {
  const start = fromBrasilia(aula1Date);
  const after = (days, time) => {
    const day = new Date(Date.parse(start) + days * 86400000);
    return fromBrasilia(toBrasilia(day).slice(0, 10) + 'T' + time);
  };
  return {
    aula1: start,
    aula2: after(1, '20:00'),
    aula3: after(2, '20:00'),
    aulaBonus: after(4, '16:00'),
    aula4: after(5, '20:00'),
  };
};

const DevflixEditor = () => {
  const { devflixInstances, currentDevflix, selectDevflix, addDevflixInstance } = useAdmin();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [path, setPath] = useState('');
  const [aula1Date, setAula1Date] = useState('');
  const [classDates, setClassDates] = useState(null);

  const handleAula1DateChange = (e) => {
    const newDate = e.target.value;
    setAula1Date(newDate);

    if (newDate) {
      const calculatedDates = calculateClassDates(newDate);
      setClassDates(calculatedDates);
    } else {
      setClassDates(null);
    }
  };

  const [creating, setCreating] = useState(false);
  const handleAddDevflix = async () => {
    // Validar o caminho
    const pathPattern = /^[a-z0-9-]+$/;
    if (!pathPattern.test(path)) {
      alert('O caminho deve conter apenas letras minúsculas, números e hífen.');
      return;
    }

    // Verificar se o caminho já existe
    if (devflixInstances.some(instance => instance.path === path)) {
      alert(`O caminho /${path} já está em uso. Por favor, escolha outro.`);
      return;
    }

    // Validar data da aula 1
    if (!classDates?.aula1) {
      alert('Por favor, informe a data da Aula 1.');
      return;
    }

    const newDevflix = {
      ...seriesDefaults,
      name: name.trim(),
      path,
      theme: 'series-2027',
      isPublished: false,
      classDates,
      bannerEnabled: false,
      banner: {
        text: '',
        buttonText: '',
        backgroundColor: '#ff3f3f',
        buttonColor: '#222222',
        buttonLink: ''
      }
    };

    setCreating(true);
    try {
      const newId = await addDevflixInstance(newDevflix);
      await selectDevflix(newId);
    } catch {
      alert('Não foi possível criar a turma. Confira o caminho e tente novamente.');
      return;
    } finally {
      setCreating(false);
    }

    setShowForm(false);
    setName('');
    setPath('');
    setAula1Date('');
    setClassDates(null);
  };

  return (
    <div className="bg-netflix-dark p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white">Instâncias DevFlix</h3>
        
        <button
          onClick={() => setShowForm(true)}
          className="px-3 py-1.5 bg-netflix-red text-white rounded hover:bg-red-700 transition-colors flex items-center"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
          </svg>
          Nova DevFlix
        </button>
      </div>
      
      {showForm && (
        <div className="mb-6 bg-netflix-black p-4 rounded-md border border-gray-700">
          <h4 className="text-white font-medium mb-4">Nova Instância DevFlix</h4>
          
          <div className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-1">Nome</label>
              <input 
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-netflix-dark border border-gray-700 rounded px-3 py-2 text-white focus:border-netflix-red focus:outline-none"
                placeholder="Ex: DevFlix 18"
              />
            </div>
            
            <div>
              <label className="block text-gray-400 text-sm mb-1">Caminho</label>
              <div className="flex items-center">
                <span className="text-gray-500 mr-1">/</span>
                <input
                  type="text"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  className="flex-1 bg-netflix-dark border border-gray-700 rounded px-3 py-2 text-white focus:border-netflix-red focus:outline-none"
                  placeholder="dev-xx"
                />
              </div>
              <p className="text-gray-500 text-xs mt-1">Apenas letras minúsculas, números e hífen.</p>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-1">Data da Aula 1 (horário de Brasília)</label>
              <input
                type="datetime-local"
                value={aula1Date}
                onChange={handleAula1DateChange}
                className="w-full bg-netflix-dark border border-gray-700 rounded px-3 py-2 text-white focus:border-netflix-red focus:outline-none"
              />
              <p className="text-gray-500 text-xs mt-1">As demais datas são sugestões. A turma será criada como rascunho com o visual 2027.</p>
            </div>

            {/* Edição das datas das aulas */}
            {classDates && (
              <div className="bg-netflix-black rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-white text-sm font-medium">Cronograma das Aulas</h5>
                  <span className="text-gray-500 text-xs">Você pode ajustar cada data individualmente</span>
                </div>

                {/* Aula 1 */}
                <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                  <span className="text-netflix-red font-medium text-sm">Aula 1</span>
                  <input
                    type="datetime-local"
                    value={toBrasilia(classDates.aula1)}
                    onChange={(e) => setClassDates(prev => ({
                      ...prev,
                      aula1: fromBrasilia(e.target.value)
                    }))}
                    className="bg-netflix-dark border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:border-netflix-red focus:outline-none"
                  />
                </div>

                {/* Aula 2 */}
                <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                  <span className="text-netflix-red font-medium text-sm">Aula 2</span>
                  <input
                    type="datetime-local"
                    value={toBrasilia(classDates.aula2)}
                    onChange={(e) => setClassDates(prev => ({
                      ...prev,
                      aula2: fromBrasilia(e.target.value)
                    }))}
                    className="bg-netflix-dark border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:border-netflix-red focus:outline-none"
                  />
                </div>

                {/* Aula 3 */}
                <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                  <span className="text-netflix-red font-medium text-sm">Aula 3</span>
                  <input
                    type="datetime-local"
                    value={toBrasilia(classDates.aula3)}
                    onChange={(e) => setClassDates(prev => ({
                      ...prev,
                      aula3: fromBrasilia(e.target.value)
                    }))}
                    className="bg-netflix-dark border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:border-netflix-red focus:outline-none"
                  />
                </div>

                {/* Aula Bônus */}
                <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                  <span className="text-yellow-500 font-medium text-sm">Bônus</span>
                  <input
                    type="datetime-local"
                    value={toBrasilia(classDates.aulaBonus)}
                    onChange={(e) => setClassDates(prev => ({
                      ...prev,
                      aulaBonus: fromBrasilia(e.target.value)
                    }))}
                    className="bg-netflix-dark border border-yellow-900/50 rounded px-2 py-1.5 text-white text-sm focus:border-yellow-500 focus:outline-none"
                  />
                </div>

                {/* Aula 4 */}
                <div className="grid grid-cols-[80px_1fr] gap-2 items-center">
                  <span className="text-netflix-red font-medium text-sm">Aula 4</span>
                  <input
                    type="datetime-local"
                    value={toBrasilia(classDates.aula4)}
                    onChange={(e) => setClassDates(prev => ({
                      ...prev,
                      aula4: fromBrasilia(e.target.value)
                    }))}
                    className="bg-netflix-dark border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:border-netflix-red focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddDevflix}
                className="px-4 py-2 bg-netflix-red text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={creating || !name.trim() || !path || !classDates?.aula1}
              >
                Criar
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {devflixInstances.map((instance) => (
          <DevflixCard 
            key={instance.id} 
            instance={instance} 
            onSelect={selectDevflix}
            isSelected={currentDevflix && currentDevflix.id === instance.id}
          />
        ))}
      </div>
      
      {devflixInstances.length === 0 && (
        <div className="text-center py-10">
          <svg className="w-16 h-16 mx-auto text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"></path>
          </svg>
          <p className="mt-4 text-gray-400">Nenhuma instância DevFlix encontrada.</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-2 px-4 py-2 bg-netflix-red text-white rounded hover:bg-red-700 transition-colors"
          >
            Criar Primeira DevFlix
          </button>
        </div>
      )}
    </div>
  );
};

export default DevflixEditor;
