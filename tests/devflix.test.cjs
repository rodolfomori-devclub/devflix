// Execute com node --test em um ambiente com Playwright e Chromium disponíveis.
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

let server, browser, origin;
before(async () => {
  const { createServer } = await import('vite');
  server = await createServer({
    mode: 'demo',
    server: { host: '127.0.0.1', port: 0 },
    define: {
      'import.meta.env.VITE_VAULT_URL': JSON.stringify('https://vault.test'),
      'import.meta.env.VITE_ORACULO_TEST': JSON.stringify('/test/events/track'),
    },
  });
  await server.listen();
  origin = server.resolvedUrls.local[0];
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function openPage(t, width = 1440, timezoneId = 'America/Sao_Paulo') {
  const page = await browser.newPage({ viewport: { width, height: 960 }, timezoneId });
  page.setDefaultTimeout(8500);
  await page.clock.setFixedTime(new Date('2026-12-24T20:00:00Z'));
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => route.request().url().startsWith(origin)
    ? route.continue() : route.abort());
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

test('a abertura aparece antes do JavaScript, permanece na rede lenta e respeita movimento reduzido', async t => {
  const page = await openPage(t, 390);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const main = Promise.withResolvers();
  const series = Promise.withResolvers();
  await page.route('**/src/main.jsx*', async route => {
    await main.promise;
    await route.continue();
  });
  await page.route('**/src/series/Series.jsx*', async route => {
    await series.promise;
    await route.continue();
  });
  const loader = page.getByRole('status', { name: 'Carregando DevFlix' });
  try {
    const boot = page.waitForRequest('**/src/main.jsx*');
    await page.goto(origin + 'previa-2027', { waitUntil: 'commit' });
    await boot;
    await loader.waitFor();
    assert.equal(await page.locator('link[href*="fonts.googleapis.com"][media="print"]').count(), 1);
    const pending = page.waitForRequest('**/src/series/Series.jsx*');
    main.resolve();
    await pending;
    assert.equal(await page.locator('link[rel="preload"][href="/series/lineup.webp"]').count(), 1);
    await page.waitForTimeout(3200);
    assert.equal(await loader.isVisible(), true);
    assert.equal(await loader.evaluate(node => node.getAnimations({ subtree: true }).length), 0);
    assert.equal(await page.locator('#dc-whatsapp-bubble').isVisible(), false);
    assert.doesNotMatch(await loader.innerText(), /%/);
  } finally {
    main.resolve();
    series.resolve();
  }
  await page.locator('.feature').waitFor();
  assert.equal(await loader.isVisible(), false);
});

test('a prévia publicada tem rotas próprias e usa a arte da série sem buscar turmas ou enviar perguntas', async t => {
  const page = await openPage(t);
  const external = [];
  page.on('request', req => {
    if (/firestore|\/api\/chat|events\/track|drive\.google/.test(req.url())) external.push(req.url());
  });
  await page.goto(origin + 'previa/teste');
  await page.getByRole('region', { name: 'Área de teste' }).waitFor({ timeout: 3400 });
  assert.equal(await page.locator('#aulas img').count(), 0);
  assert.deepEqual(await page.locator('.episode strong').allTextContents(),
    ['Seu primeiro código', 'Do código à tela', 'Programando com IA', 'Seu projeto no ar']);
  await page.getByRole('link', { name: 'Após a Aula 1' }).click();
  await page.waitForURL('**/previa/teste-retorno');
  await page.getByRole('button', { name: 'Lembrar da Aula 2' }).waitFor();
  await page.getByRole('button', { name: 'Giovanna', exact: true }).click();
  await page.getByRole('textbox', { name: 'Digite uma pergunta' }).fill('O texto continua branco');
  await page.getByRole('button', { name: 'Enviar pergunta' }).click();
  await page.locator('#thread .speech:not(.me)').filter({ hasText: 'color: white' }).waitFor();
  assert.deepEqual(external, []);
});

test('área de teste alterna entre aulas, reinicia a experiência e não envia dados à operação', async t => {
  const page = await openPage(t, 390);
  const requests = [];
  page.on('request', req => {
    if (!req.url().startsWith('https://fonts.googleapis.com/') &&
      (!req.url().startsWith(origin) || req.url().includes('/events/track'))) requests.push(req.url());
  });
  await page.goto(origin + 'teste');
  const bar = page.getByRole('region', { name: 'Área de teste' });
  await bar.waitFor({ timeout: 3500 });
  assert.equal(await page.getByRole('checkbox', { name: /Compartilhar/ }).count(), 0);
  assert.match(await page.locator('#announcement').innerText(), /Aula 1 começa/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole('button', { name: 'Começar Missão Zero' }).click();
  await page.getByRole('button', { name: 'purple' }).click();
  await page.getByRole('button', { name: 'Concluir missão' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Lembrar da Aula 1' }).waitFor();
  await bar.getByRole('link', { name: 'Após a Aula 1' }).click();
  await page.getByRole('button', { name: 'Lembrar da Aula 2' }).waitFor();
  assert.match(await page.locator('#announcement').innerText(), /Aula 2 começa/);
  await bar.getByRole('link', { name: 'Antes da Aula 1' }).click();
  await page.getByRole('button', { name: 'Lembrar da Aula 1' }).waitFor();
  await page.getByRole('button', { name: 'Giovanna', exact: true }).click();
  await page.getByRole('button', { name: 'Ouvir apresentação' }).click();
  await page.getByRole('button', { name: 'Pular apresentação' }).waitFor();
  await page.keyboard.press('Escape');
  await page.evaluate(() => localStorage.setItem('devflix:mission:outra:outra', 'blue'));
  await bar.getByRole('button', { name: 'Recomeçar' }).click();
  await page.getByRole('button', { name: 'Começar Missão Zero' }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('devflix:mission:outra:outra')), 'blue');
  await page.getByRole('button', { name: 'Giovanna', exact: true }).click();
  await page.getByRole('button', { name: 'Pular apresentação' }).waitFor();
  const question = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  await question.fill('Por que o texto continua branco?');
  await question.press('Enter');
  await page.locator('#thread .speech:not(.me)').filter({ hasText: 'color: white' }).waitFor();
  assert.deepEqual(requests, []);
});

test('o retorno do Vault troca o código uma vez e abre o admin sem outro login', async t => {
  const page = await openPage(t);
  let exchanges = 0;
  let logins = 0;
  await page.addInitScript(() => {
    sessionStorage.setItem('vault_code_verifier', 'teste');
    sessionStorage.setItem('vault_oauth_state', 'local');
  });
  await page.route('https://vault.test/oauth/authorize**', route => {
    logins++;
    return route.fulfill({ body: 'novo login' });
  });
  await page.route('https://vault.test/oauth/token', route => {
    exchanges++;
    const claims = Buffer.from(JSON.stringify({ sub: 'admin-local', name: 'Teste' })).toString('base64url');
    return route.fulfill({ json: { access_token: `local.${claims}.fixture` } });
  });
  await page.goto(origin + 'callback?code=local&state=local');
  await page.locator('header, body:has-text("novo login"), h1:has-text("Erro de Autenticação")').first().waitFor();
  assert.equal(exchanges, 1);
  assert.equal(logins, 0);
  assert.equal(page.url(), origin + 'admin/dev');
  await page.getByText('Painel Principal').first().waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('vault_code_verifier')), null);
});

test('o painel renova a sessão expirada uma única vez antes de redirecionar', async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    localStorage.setItem('vault_access_token', 'local.' + btoa(JSON.stringify({ sub: 'admin-local', exp: 1 })) + '.fixture');
    localStorage.setItem('vault_refresh_token', 'renovar');
  });
  let refreshes = 0;
  await page.route('https://vault.test/oauth/authorize**', route => route.fulfill({ body: 'novo login' }));
  await page.route('https://vault.test/oauth/token', route => {
    refreshes++;
    const data = route.request().postDataJSON();
    assert.equal(data.grant_type, 'refresh_token');
    assert.equal(data.refresh_token, 'renovar');
    const user = Buffer.from(JSON.stringify({ sub: 'admin-local' })).toString('base64url');
    return route.fulfill({ json: { access_token: `local.${user}.fixture`, refresh_token: 'rotacionado' } });
  });
  await page.goto(origin + 'admin/dev');
  await page.locator('header, body:has-text("novo login")').first().waitFor();
  assert.equal(refreshes, 1);
  await page.getByText('Painel Principal').first().waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('vault_refresh_token')), 'rotacionado');
});

test('o retorno do Vault rejeita estado de outra tentativa antes da troca', async t => {
  const page = await openPage(t);
  let exchanges = 0;
  await page.route('https://vault.test/oauth/authorize**', route => route.fulfill({ body: 'login' }));
  await page.route('https://vault.test/oauth/token', route => {
    exchanges++;
    return route.fulfill({ status: 400, json: {} });
  });
  await page.goto(origin + 'admin');
  await page.waitForURL('https://vault.test/oauth/authorize**');
  await page.goto(origin + 'callback?code=local&state=outro');
  await page.getByRole('button', { name: 'Tentar Novamente' }).waitFor();
  assert.equal(exchanges, 0);
});

test('sem código o retorno mostra uma tentativa de recuperação sem abrir o painel', async t => {
  const page = await openPage(t);
  await page.goto(origin + 'callback?error=access_denied');
  await page.getByRole('button', { name: 'Tentar Novamente' }).waitFor();
  assert.equal(await page.locator('header').count(), 0);
});

test('o atalho /admin inicia login protegido em vez de procurar uma turma', async t => {
  const page = await openPage(t);
  await page.route('https://vault.test/oauth/authorize**', route => route.fulfill({ body: 'login' }));
  await page.goto(origin + 'admin');
  await page.waitForURL('https://vault.test/oauth/authorize**');
  const params = new URL(page.url()).searchParams;
  assert.equal(params.get('redirect_uri'), origin + 'callback');
  assert.equal(params.get('code_challenge_method'), 'S256');
});

test('o endereço sem turma permite abrir o login do admin e não vira um 404', async t => {
  const page = await openPage(t);
  await page.goto(origin);
  await page.locator('h1').first().waitFor();
  const entry = page.getByRole('link', { name: 'Acessar painel' });
  assert.equal(await entry.count(), 1);
  assert.equal(await entry.getAttribute('href'), '/admin/dev');
});

test('o cronograma e o lembrete mostram Brasília mesmo em outro fuso', async t => {
  const page = await openPage(t, 390, 'Europe/Lisbon');
  await page.goto(origin + 'previa-2027/cronograma');
  await page.locator('.seriesSubpage .still').first().waitFor();
  assert.match(await page.locator('.seriesSubpage').innerText(), /20:00/);
  assert.match(await page.locator('.seriesSubpage').innerText(), /Brasília/);
});

test('despublicar a turma invalida a cópia local antes de reabrir a capa', async t => {
  const page = await openPage(t);
  await page.goto(origin + 'previa-2027');
  await page.locator('.series .feature').waitFor();
  await page.evaluate(async () => {
    const db = await import('/src/firebase/firebaseService.js');
    await db.updateDevflixInstance('previa-2027', { isPublished: false });
  });
  await page.evaluate(() => {
    history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.getByRole('link', { name: 'Acessar painel' }).waitFor();
  await page.goBack();
  await page.waitForURL('**/error?**403');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('devflix-previa-2027')), null);
});

test('a troca de semana copia o visual, usa datas novas e mantém a cópia privada', async t => {
  const page = await openPage(t);
  await page.goto(origin + 'previa-2027');
  await page.locator('.series .feature').waitFor();
  const copy = await page.evaluate(async () => {
    const db = await import('/src/firebase/firebaseService.js');
    const dates = { aula1: '2027-01-18T23:00:00.000Z' };
    const when = '2027-01-11T22:30:00.000Z';
    await db.updateDevflixInstance('previa-2027', {
      materials: [{ classId: '1', items: [{ locked: true, scheduledUnlock: when }] }],
      headerLinks: [{ visible: false, scheduledVisibility: when }],
      banner: { scheduledVisibility: when },
    });
    const id = await db.duplicateDevflixInstance('previa-2027', 'semana-2', 'Semana seguinte', dates);
    return db.getDevflixById(id);
  });
  const shifted = '2027-01-18T22:30:00.000Z';
  assert.equal(copy.materials[0].items[0].scheduledUnlock, shifted);
  assert.equal(copy.banner.scheduledVisibility, shifted);
  assert.equal(copy.headerLinks[0].scheduledVisibility, shifted);
  assert.equal(copy.theme, 'series-2027');
  assert.equal(copy.title, 'Programador do Futuro + IA');
  assert.equal(copy.isPublished, false);
  assert.deepEqual(copy.classDates, { aula1: '2027-01-18T23:00:00.000Z' });
});

for (const width of [1440, 390]) {
  test(`missão, lembrete e menu em ${width}px`, async t => {
    const page = await openPage(t, width);
    const button = name => page.getByRole('button', { name, exact: true });
    await page.goto(origin + 'previa-2027');
    await button('Começar Missão Zero').click();
    assert.ok(await button('Concluir missão').isDisabled());
    await button('purple').click();
    assert.equal(await page.locator('#ink').textContent(), 'purple');
    await button('Concluir missão').click();
    const download = page.getByRole('link', { name: 'Baixar meu código' });
    assert.match(decodeURIComponent(await download.getAttribute('href')), /background: purple/);
    await page.getByRole('dialog').getByText('Definir lembrete').click();
    const ics = decodeURIComponent(await page.locator('a[download$=".ics"]').getAttribute('href'));
    assert.match(ics, /DTSTART:20270111T230000Z/);
    assert.match(ics, /TRIGGER:-PT15M/);
    await page.keyboard.press('Escape');
    await page.reload();
    await button('Lembrar da Aula 1').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.equal(await page.locator('#announcement').evaluate(el => el.offsetHeight), width < 700 ? 46 : 48);
    if (width < 700) await button('Abrir menu').click();
    await page.getByRole('link', { name: 'Cronograma', exact: true }).click();
    await page.locator('.seriesSubpage h1').waitFor();
    assert.equal(await page.locator('.seriesSubpage .still').count(), 4);
  });
}

test('Oráculo só recebe visualizações consentidas e não recebe dados da conversa', async t => {
  const page = await openPage(t);
  const events = [];
  await page.route('**/test/events/track', route => {
    events.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  await page.goto(origin + 'previa-2027?email=teste@example.com');
  const consent = page.getByRole('checkbox', { name: /Compartilhar/ });
  await consent.waitFor({ timeout: 3200 });
  assert.equal(await consent.isChecked(), false);
  assert.equal(events.length, 0);
  await consent.check();
  await page.getByRole('button', { name: 'Começar Missão Zero' }).click();
  await page.getByRole('button', { name: 'blue' }).click();
  await page.getByRole('button', { name: 'Concluir missão' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Definir lembrete' }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await consent.waitFor();
  assert.equal(await consent.isChecked(), true);
  assert.deepEqual(events.map(e => e.blockId), ['previa-2027:capa', 'previa-2027:missao', 'previa-2027:missao:concluida', 'previa-2027:lembrete:1']);
  assert.match(events[0].visitorKey, /^vk_[a-f0-9-]{36}$/);
  for (const event of events) {
    assert.deepEqual(event, { type: 'page_view', visitorKey: events[0].visitorKey, channelSlug: 'devflix', blockKind: 'devflix', blockId: event.blockId });
  }
  await consent.uncheck();
  await page.getByRole('button', { name: 'Giovanna', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  assert.equal(events.length, 4);
});

test('a agenda da turma e a Missão Zero funcionam sem API e protegem dados pessoais', async t => {
  const page = await openPage(t);
  const sent = [];
  page.on('request', req => { if (req.url().includes('/api/chat/')) sent.push(req.url()); });
  await page.goto(origin + 'previa-2027#giovanna');
  const field = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  for (const [question, expected] of [
    ['Quando é a aula 2?', /12 jan.*20h/],
    ['Como faço a missão zero?', /escolha uma cor/i],
    ['Como ativo o lembrete?', /Salvar no calendário/i],
    ['Meu email é aluna@example.com', /dados pessoais/i],
  ]) {
    await field.fill(question);
    await field.press('Enter');
    await page.locator('#thread .speech:not(.me)').filter({ hasText: expected }).waitFor({ timeout: 2500 });
  }
  assert.deepEqual(sent, []);
  assert.doesNotMatch(await page.locator('#thread').innerText(), /aluna@example/);
});

test('Giovanna recebe texto progressivo, preserva a sessão e recupera a pergunta se a rede falhar', async t => {
  const page = await openPage(t, 390);
  const requests = [];
  await page.route('**/api/chat/stream', route => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 2) return route.fulfill({ status: 429, body: '' });
    const body = [
      { type: 'start', conversationId: 'local' },
      { type: 'content', delta: 'Teste **seu ' },
      { type: 'content', delta: 'botão**.' },
      { type: 'complete', conversationId: 'local' },
    ].map(event => 'data: ' + JSON.stringify(event) + '\n\n').join('');
    return route.fulfill({ contentType: 'text/event-stream', body });
  });
  await page.goto(origin + 'previa-2027');
  const open = page.getByRole('button', { name: 'Giovanna', exact: true });
  await open.click();
  const field = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  await field.fill('Como testo o CSS?');
  await field.press('Enter');
  await page.locator('#thread b').waitFor();
  assert.equal(await page.locator('#thread b').textContent(), 'seu botão');
  await page.keyboard.press('Escape');
  await page.locator('.actions a').click();
  await page.locator('.seriesSubpage h1').waitFor();
  await open.click();
  await page.locator('#thread b').waitFor();
  await field.fill('E agora?');
  await field.press('Enter');
  await page.getByRole('alert').waitFor();
  assert.equal(requests[1].conversationId, 'local');
  assert.equal(await field.inputValue(), 'E agora?');
  assert.equal(await page.locator('iframe').count(), 0);
});

test('a turma clássica não recebe a nova capa e desativar a IA retira o chat', async t => {
  const page = await openPage(t);
  await page.goto(origin + 'previa-2027');
  await page.locator('.series .feature').waitFor();
  for (const theme of ['series-2027', 'classic']) {
    await page.evaluate(async theme => {
      const db = await import('/src/firebase/firebaseService.js');
      const path = 'turma-' + theme;
      const id = await db.duplicateDevflixInstance('previa-2027', path, theme, {});
      await db.updateDevflixInstance(id, { theme, isPublished: true, headerButtonsConfig: { aiChat: { enabled: false } } });
      window.history.pushState({}, '', '/' + path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, theme);
    await page.locator(theme === 'classic' ? 'nav.fixed' : '.series .feature').waitFor();
    await page.getByRole('link', { name: 'Home', exact: true }).first().waitFor();
    assert.equal(await page.locator('.series .feature').count(), theme === 'classic' ? 0 : 1);
    assert.equal(await page.getByRole('button', { name: 'Giovanna', exact: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Fale com a IA', exact: true }).count(), 0);
  }
});

test('painel salva o visual na turma após login completo e abre de novo sem nova autorização', async t => {
  const page = await openPage(t);
  let logins = 0;
  let exchanges = 0;
  await page.route('https://vault.test/oauth/authorize**', route => {
    logins++;
    const params = new URL(route.request().url()).searchParams;
    const callback = new URL(params.get('redirect_uri'));
    callback.searchParams.set('code', 'teste');
    callback.searchParams.set('state', params.get('state'));
    return route.fulfill({ status: 302, headers: { location: callback.href } });
  });
  await page.route('https://vault.test/oauth/token', route => {
    exchanges++;
    const body = route.request().postDataJSON();
    assert.equal(body.grant_type, 'authorization_code');
    assert.ok(body.code_verifier);
    const claims = Buffer.from(JSON.stringify({ sub: 'local', name: 'Admin da prévia' })).toString('base64url');
    return route.fulfill({ json: { access_token: `local.${claims}.fixture` } });
  });
  await page.goto(origin + 'admin/dev');
  await page.getByText('Painel Principal').first().waitFor();
  await page.goto(origin + 'admin/dev/about-course');
  const saveAbout = page.getByRole('button', { name: /Aplicar Padrão|Salvar Alterações/ }).first();
  await saveAbout.waitFor();
  assert.ok(await saveAbout.isEnabled());
  await page.getByRole('link', { name: 'Configurações', exact: true }).click();
  const theme = page.getByRole('combobox', { name: 'Visual da turma' });
  await theme.waitFor();
  assert.equal(await theme.inputValue(), 'series-2027');
  for (const value of ['classic', 'series-2027']) {
    await theme.selectOption(value);
    await page.waitForFunction(async target => {
      const db = await import('/src/firebase/firebaseService.js');
      return (await db.getDevflixById('previa-2027')).theme === target;
    }, value);
    assert.equal(await theme.inputValue(), value);
  }
  await page.goto(origin);
  await page.waitForURL(origin + 'admin/dev');
  await page.getByRole('heading', { name: 'Painel Principal' }).waitFor();
  assert.equal(logins, 1);
  assert.equal(exchanges, 1);
  await page.getByRole('button', { name: 'Nova DevFlix' }).click();
  await page.getByPlaceholder('Ex: DevFlix 18').fill('Nova turma');
  await page.getByPlaceholder('dev-xx').fill('nova-turma');
  await page.locator('input[type=datetime-local]').first().fill('2027-02-08T19:30');
  await page.getByRole('button', { name: 'Criar', exact: true }).click();
  await page.waitForFunction(async () => {
    const db = await import('/src/firebase/firebaseService.js');
    return !!(await db.getDevflixById('nova-turma'));
  });
  const created = await page.evaluate(async () => {
    const db = await import('/src/firebase/firebaseService.js');
    return db.getDevflixById('nova-turma');
  });
  assert.equal(created.isPublished, false);
  assert.equal(created.theme, 'series-2027');
  assert.equal(created.title, 'Programador do Futuro + IA');
  assert.match(created.subtitle, /^Crie seu primeiro projeto/);
  assert.deepEqual(created.classes.map(lesson => lesson.title),
    ['Seu primeiro código', 'Do código à tela', 'Programando com IA', 'Seu projeto no ar']);
  assert.ok(created.classes.every(lesson => !lesson.coverImage));
  assert.equal(created.classDates.aula1, '2027-02-08T22:30:00.000Z');
});

test('o link da Giovanna abre a conversa e oferece o lembrete da próxima aula da semana', async t => {
  const page = await openPage(t);
  await page.clock.setFixedTime(new Date('2027-01-12T01:00:00Z'));
  await page.goto(origin + 'previa-2027#giovanna');
  await page.getByRole('dialog', { name: 'Giovanna' }).waitFor();
  await page.getByRole('button', { name: /Próxima aula/ }).click();
  const link = await page.locator('a[download$=".ics"]').getAttribute('href');
  assert.match(decodeURIComponent(link), /DTSTART:20270112T230000Z/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Lembrar da Aula 2' }).waitFor();
});

test('a apresentação só toca uma vez por turma, pode ser repetida e para ao fechar', async t => {
  const page = await openPage(t);
  const open = page.getByRole('button', { name: 'Giovanna', exact: true });
  await page.goto(origin + 'previa-2027');
  await open.click();
  await page.waitForFunction(() => document.querySelector('#panel video')?.currentTime > 0);
  const clip = await page.locator('#panel video').elementHandle();
  assert.equal(await clip.getAttribute('src'), '/series/giovanna.mp4');
  assert.ok(await clip.evaluate(audio => audio.duration > 6 && audio.duration < 18 && audio.playsInline && audio.videoWidth >= 960));
  await page.getByRole('button', { name: 'Pular apresentação' }).click();
  await page.getByRole('button', { name: 'Ouvir apresentação' }).click();
  await page.waitForFunction(() => !document.querySelector('#panel video').paused);
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'detached' });
  assert.ok(await clip.evaluate(audio => audio.paused));
  await page.reload();
  await open.click();
  await page.getByRole('button', { name: 'Ouvir apresentação' }).waitFor();
  assert.ok(await page.locator('#panel video').evaluate(audio => audio.paused));
});

test('a nova voz tem legendas próprias e volta ao convite após a última frase', async t => {
  const page = await openPage(t, 390);
  await page.goto(origin + 'previa-2027#giovanna');
  await page.getByRole('button', { name: 'Ouvir apresentação' }).click();
  for (const text of [
    'Oi, eu sou a Giovanna.',
    'Vem cá, escolhe uma cor pra esse botão.',
    'Eu quero te mostrar o que acontece',
    'quando você muda uma palavrinha no código.',
    'Bora criar seu primeiro botão comigo?',
  ]) {
    await page.getByRole('heading', { name: text, exact: true }).waitFor();
  }
  assert.equal(await page.locator('#panel video').evaluate(audio => audio.ended), true);
});

test('a prévia responde na própria origem, reage à cor e mede somente totais locais', async t => {
  const page = await openPage(t, 390);
  const urls = [];
  page.on('request', req => { if (req.url().endsWith('/api/chat/stream')) urls.push(req.url()); });
  await page.goto(origin + 'previa-2027#giovanna');
  await page.getByRole('button', { name: 'Fazer a Missão Zero' }).click();
  await page.getByRole('button', { name: 'purple' }).click();
  assert.equal(await page.locator('.gioScene').getAttribute('data-color'), 'purple');
  await page.getByRole('button', { name: 'Concluir missão' }).click();
  await page.getByRole('button', { name: 'Conversar com a Giovanna' }).click();
  const field = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  await field.fill('Por que o texto continua branco?');
  await field.press('Enter');
  await page.locator('#thread .speech:not(.me)').filter({ hasText: 'color: white' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('#talk input').readOnly);
  assert.deepEqual(urls, [origin + 'api/chat/stream']);
  assert.ok(await page.evaluate(() => !JSON.stringify(localStorage).includes('texto continua branco')));
  await page.goto(origin + 'previa-2027#consumo');
  await page.getByText('1 resposta', { exact: true }).waitFor();
  await page.getByLabel('Pessoas que conversam').fill('20000');
  await page.getByText(/Acima da meta/).waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
});

test('ditado em português exige ação, permite revisar e cancela ao fechar', async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { window.ditado = this; }
      abort() { window.parou = true; }
    };
  });
  const requests = [];
  page.on('request', request => { if (request.url().endsWith('/api/chat/stream')) requests.push(request.url()); });
  await page.goto(origin + 'previa-2027#giovanna');
  const field = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  await field.fill('Minha dúvida');
  const mic = page.getByRole('button', { name: 'Ditar pergunta' });
  await mic.click();
  assert.equal(await page.evaluate(() => window.ditado.lang), 'pt-BR');
  await page.evaluate(() => {
    window.ditado.onresult({ results: [[{ transcript: 'sobre CSS' }]] });
    window.ditado.onend();
  });
  await page.waitForFunction(() => document.querySelector('#talk input').value === 'Minha dúvida sobre CSS');
  assert.equal(await field.inputValue(), 'Minha dúvida sobre CSS');
  await mic.click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.parou);
  assert.deepEqual(requests, []);
});

test('trocar a turma separa introdução, cor e conversas, inclusive ao pedir ajuda', async t => {
  const page = await openPage(t, 375);
  const btn = name => page.getByRole('button', { name, exact: true });
  await page.goto(origin + 'previa-2027');
  await btn('Começar Missão Zero').click();
  await btn('blue').click();
  await btn('Pedir ajuda').click();
  await btn('Fazer a Missão Zero').click();
  assert.equal(await page.locator('#ink').textContent(), 'blue');
  await btn('Concluir missão').click();
  await btn('Conversar com a Giovanna').click();
  const field = page.getByRole('textbox', { name: 'Digite uma pergunta' });
  await field.fill('Como começo pelo celular?');
  await field.press('Enter');
  await page.waitForFunction(() => !document.querySelector('#talk input').readOnly);
  await page.evaluate(async () => {
    const db = await import('/src/firebase/firebaseService.js');
    const id = await db.duplicateDevflixInstance('previa-2027', 'semana-2', 'Semana seguinte', { aula1: '2027-01-18T23:00:00.000Z' });
    await db.updateDevflixInstance(id, { isPublished: true });
    history.pushState({}, '', '/semana-2#consumo');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.getByText('0 respostas', { exact: true }).waitFor();
  await btn('Fechar').click();
  await btn('Giovanna').click();
  await btn('Fazer a Missão Zero').waitFor();
  assert.equal(await page.locator('#thread .speech').count(), 0);
  await btn('Fazer a Missão Zero').click();
  assert.equal(await page.locator('#ink').textContent(), 'red');
});

test('microfone negado ou indisponível preserva o texto e a opção de envio', async t => {
  const page = await openPage(t);
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { this.onerror({ error: 'not-allowed' }); }
    };
  });
  await page.goto(origin + 'previa-2027#giovanna');
  const field = page.locator('#talk input');
  await field.fill('Minha pergunta');
  const mic = page.getByRole('button', { name: 'Ditar pergunta' });
  await mic.click();
  await page.getByText(/Microfone bloqueado/).waitFor();
  await page.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = undefined; });
  await mic.click();
  await page.getByText(/Ditado indisponível/).waitFor();
  assert.equal(await field.inputValue(), 'Minha pergunta');
  assert.ok(await page.getByRole('button', { name: 'Enviar pergunta' }).isEnabled());
});

test('a prévia nunca envia perguntas para fora e para o pedido quando o aluno fecha', async t => {
  const page = await openPage(t);
  await page.goto(origin + 'previa-2027#giovanna');
  const field = page.locator('#talk input');
  await field.fill('Por que o meu CSS não funciona?');
  const request = page.waitForRequest('**/api/chat/stream');
  await field.press('Enter');
  assert.equal((await request).url(), origin + 'api/chat/stream');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Giovanna', exact: true }).click();
  await page.getByText(/Resposta interrompida/).waitFor();
  assert.equal(await field.inputValue(), 'Por que o meu CSS não funciona?');
});
