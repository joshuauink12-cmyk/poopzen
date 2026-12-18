const {test,before,after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const {existsSync} = require('node:fs');
const {readFile} = require('node:fs/promises');
const {createServer} = require('node:http');
const {resolve,dirname,extname} = require('node:path');
const headers = require('../vercel.json').headers[0].headers;
const key = 'poopzen.entries.v1';
const activeKey = 'poopzen.session.v1';
const root = resolve(__dirname,'../dist');
let server, browser, base;

before(async () => {
  const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webp':'image/webp','.json':'application/json'};
  server = createServer(async (req,res) => {
    const name = req.url === '/' ? 'index.html' : req.url.slice(1);
    const path = resolve(root,name);
    try {
      const speech = /^narration\/(af_heart|am_michael|ef_dora|em_alex)\/[a-z0-9-]+\.mp3$/.test(name);
      if ((!speech && ![root,resolve(root,'audio'),resolve(root,'revelation'),resolve(root,'wisdom'),resolve(root,'wisdom/images')].includes(dirname(path))) || !types[extname(name)]) throw Error('unknown asset');
      const body = await readFile(path);
      for (const {key,value} of headers) res.setHeader(key,value);
      res.setHeader('content-type',types[extname(name)]);
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  const executablePath = process.env.POOPZEN_CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  browser = await chromium.launch({executablePath});
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function scenario(callback,options = {}) {
  const context = await browser.newContext({timezoneId:'Europe/Amsterdam',...options});
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    page.on('console',message => {if (message.type() === 'error') errors.push(message.text());});
    page.on('request',req => {if (!req.url().startsWith(base) && !req.url().startsWith('blob:')) errors.push(req.url());});
    await page.goto(base);
    const button = name => page.getByRole('button',{name,exact:true});
    const nav = name => page.getByRole('navigation').getByRole('link',{name,exact:true});
    const form = page.locator('#entry-form');
    await callback({page,context,button,nav,form});
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
}

function radio(form,group,name) {
  return form.getByRole('group',{name:group,exact:true}).getByRole('radio',{name,exact:true});
}

function synthetic(date,id,fields = {}) {
  return {id,date:date.toISOString(),notes:'',before:null,mood:null,type:4,poop:true,duration:null,relief:null,...fields};
}

test('timer, touch and keyboard mood regression, recoverable draft, required Bristol, exact edit, and duplicate save', async () => {
  await scenario(async ({page,button,nav,form}) => {
    await page.clock.setFixedTime(new Date());
    await button('Start a poop').tap();
    const start = page.locator('#start-form');
    await start.getByRole('radio',{name:'Rough',exact:true}).tap();
    await button('Start timer').tap();
    await page.getByRole('timer').waitFor();
    const started = await page.evaluate(key => JSON.parse(localStorage.getItem(key)),activeKey);
    await page.reload();
    await button('Finish poop').waitFor();
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).startedAt,activeKey),started.startedAt);
    await page.evaluate(key => {
      const session = JSON.parse(localStorage.getItem(key));
      session.startedAt = Date.now()-50000;
      localStorage.setItem(key,JSON.stringify(session));
    },activeKey);
    await button('Finish poop').tap();
    const before = radio(form,'Mood before','Rough');
    assert.ok(await before.isChecked());
    await radio(form,'Mood before','Good').tap();
    const after = radio(form,'Mood after','Okay');
    await after.focus();
    await page.keyboard.press('ArrowRight');
    assert.ok(await radio(form,'Mood after','Good').isChecked());
    await radio(form,'Mood after','Great').click();
    await form.getByLabel('Notes').fill('<b>literal note</b>');
    await button('Save entry').tap();
    await page.getByText('Choose a Bristol type or Unable to identify.').waitFor();
    await form.getByRole('radio',{name:'Unable to identify',exact:true}).tap();
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.draft?.type === '0',activeKey);
    await page.reload();
    await button('Save check-in').tap();
    assert.ok(await radio(form,'Mood before','Good').isChecked());
    assert.ok(await radio(form,'Mood after','Great').isChecked());
    assert.equal(await form.getByLabel('Notes').inputValue(),'<b>literal note</b>');
    assert.equal(await form.getByLabel('Seconds',{exact:true}).inputValue(),'50');
    await form.evaluate(element => {element.requestSubmit();element.requestSubmit();});
    await page.locator('#recap-dialog .wisdom-debrief summary').click();
    await page.getByRole('heading',{name:'The throne has spoken.'}).waitFor();
    await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).tap();
    await nav('Journal').tap();
    await page.getByText('<b>literal note</b>',{exact:true}).waitFor();
    await button('Edit entry').tap();
    assert.equal(await form.getByLabel('Minutes',{exact:true}).inputValue(),'0');
    await form.getByLabel('Notes').fill('Revised');
    await button('Save entry').tap();
    await page.getByText('Revised',{exact:true}).waitFor();
    const [entry] = await page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
    assert.deepEqual([entry.before,entry.mood,entry.duration,entry.type],[3,4,50,0]);
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).length,key),1);
  },{viewport:{width:400,height:800},hasTouch:true,isMobile:true});
});

test('manual logs, mood-only entries, validation, discard and confirmed deletion', async () => {
  await scenario(async ({page,button,nav,form}) => {
    const manual = () => page.locator('header').getByRole('button',{name:'Manual log',exact:true}).click();
    await manual();
    await button('Save entry').click();
    await page.getByText('Choose a Bristol type or Unable to identify.').waitFor();
    await form.getByRole('radio',{name:/The Zen Master/}).check();
    await form.getByLabel('Seconds',{exact:true}).fill('60');
    await button('Save entry').click();
    await page.getByText('Enter whole minutes and 0–59 seconds.').waitFor();
    await form.getByLabel('Seconds',{exact:true}).fill('0');
    await button('Save entry').click();
    await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).click();
    await manual();
    await form.getByLabel('Count as a bowel movement').uncheck();
    assert.equal(await form.getByRole('group',{name:'Bristol stool type'}).isVisible(),false);
    await radio(form,'Mood before','Okay').check();
    await button('Save entry').click();
    await page.getByRole('status').getByText('Entry saved.').waitFor();
    await button('Start a poop').click();
    await page.locator('#start-form').getByRole('radio',{name:'Good',exact:true}).check();
    await button('Start timer').click();
    await button('Discard session').click();
    await button('Cancel').click();
    await page.getByRole('timer').waitFor();
    await button('Discard session').click();
    await button('Discard').click();
    await button('Start a poop').waitFor();
    assert.equal(await page.locator('.session-stats .stat-value').first().textContent(),'1');
    await nav('Journal').click();
    await page.getByRole('heading',{name:'Mood check-in'}).waitFor();
    await page.getByRole('listitem').filter({hasText:'Mood check-in'}).getByRole('button',{name:'Delete entry'}).click();
    await page.getByRole('heading',{name:'Delete this entry?'}).waitFor();
    await button('Delete').click();
    await page.getByRole('status').getByText('Entry deleted.').waitFor();
    assert.equal(await button('Delete entry').count(),1);
  });
});

test('overview, insight ranges and denominators, plus journal filters', async () => {
  await scenario(async ({page,nav}) => {
    const now = new Date();
    const prior = days => new Date(now.getTime()-days*86400000);
    const entries = [
      synthetic(now,'a',{duration:0,before:0,mood:2,relief:5,notes:'Té y descanso'}),
      synthetic(now,'b',{duration:60,before:3,mood:2,type:null}),
      synthetic(now,'c',{mood:4,type:0}),
      synthetic(prior(20),'d',{duration:120,before:2,mood:2}),
      synthetic(prior(60),'e',{duration:120}),
      synthetic(prior(120),'f'),
      synthetic(now,'g',{poop:false,type:null,before:1,mood:4})
    ];
    await page.evaluate(([key,entries]) => localStorage.setItem(key,JSON.stringify(entries)),[key,entries]);
    await page.reload();
    assert.deepEqual(await page.locator('.session-stats .stat-value').allTextContents(),['3','30 s','1 min 0 s','+0.5']);
    await nav('Insights').click();
    await page.getByRole('heading',{name:'Bristol distribution'}).waitFor();
    let values = await page.locator('.session-stats .stat-value').allTextContents();
    assert.deepEqual(values,['3','1 min 0 s','30 s','50%','+0.5']);
    assert.equal(await page.locator('.breakdown li').filter({hasText:'Unclassified (older entry)'}).locator('strong').textContent(),'1');
    for (const [range,count] of [['30','4'],['90','5'],['0','6']]) {
      await page.getByLabel('Time range').selectOption(range);
      assert.equal(await page.locator('.session-stats .stat-value').first().textContent(),count);
    }
    await nav('Journal').click();
    await page.getByLabel('Search notes').fill('Té');
    assert.equal(await page.getByRole('button',{name:'Edit entry'}).count(),1);
    await page.getByLabel('Filter by mood').selectOption('4');
    await page.getByText('No entries match these filters.').waitFor();
    await page.getByRole('button',{name:'Clear filters'}).click();
    await page.getByLabel('Filter by Bristol type').selectOption('legacy');
    assert.equal(await page.getByRole('button',{name:'Edit entry'}).count(),1);
    await page.getByLabel('Filter by date').fill('2000-01-01');
    await page.getByText('No entries match these filters.').waitFor();
  });
});

test('v2 import, duplicates, malformed backups, export safety and confirmation for replace and clear', async () => {
  await scenario(async ({page,button,nav}) => {
    const old = synthetic(new Date(),'old',{notes:'=SUM(1,2)',type:null,duration:50});
    await nav('Settings').click();
    const importText = async (text,mode='merge') => {
      await button('Import JSON backup').click();
      await page.getByLabel('Backup file').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(text)});
      await page.getByLabel('Import mode').selectOption(mode);
      await button('Import backup').click();
    };
    await importText('{"version":2,"entries":[{}]}');
    await page.getByText('This backup is invalid or unsupported. Your journal was not changed.').waitFor();
    assert.equal(await page.evaluate(key => localStorage.getItem(key),key),null);
    await button('Cancel').click();
    await importText(JSON.stringify({version:2,entries:[old,old]}));
    await page.getByText('Entries imported: 1. Duplicates skipped: 1.').waitFor();
    for (const format of ['JSON','CSV']) {
      const [download] = await Promise.all([page.waitForEvent('download'),button('Export '+format).click()]);
      const data = await readFile(await download.path(),'utf8');
      if (format === 'JSON') {
        assert.equal(JSON.parse(data).entries[0].duration,50);
        assert.equal(JSON.parse(data).entries[0].type,null);
      } else assert.ok(data.includes('"\'=SUM(1,2)"'));
    }
    const safeText = '<img src=x onerror=alert(1)>';
    const next = synthetic(new Date(),'new',{notes:safeText});
    const file = JSON.stringify({version:3,entries:[next]});
    await importText(file,'replace');
    await page.getByRole('heading',{name:'Replace journal?'}).waitFor();
    await button('Cancel').click();
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key))[0].id,key),'old');
    await importText(file,'replace');
    await button('Replace').click();
    await nav('Journal').click();
    await page.getByText(safeText,{exact:true}).waitFor();
    assert.equal(await page.locator('#journal-results img').count(),0);
    await nav('Settings').click();
    await button('Delete all entries').click();
    await button('Delete').click();
    await page.getByText('Journal cleared.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(key => localStorage.getItem(key),key),null);
  });
});

test('all views fit nine widths, both themes and languages, with mascot clearance and visible keyboard focus', async () => {
  await scenario(async ({page,button}) => {
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').textContent(),'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'),'main');
    const names = {
      en:['Let that shit go.','Journal','Insights','Zen Corner','Settings'],
      es:['Suelta esa mierda.','Diario','Estadísticas','Rincón Zen','Ajustes']
    };
    const routes = ['dashboard','journal','insights','zen','settings'];
    for (const lang of ['en','es']) {
      await page.locator('#language').selectOption(lang);
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      for (const theme of ['light','dark']) {
        await page.goto(base+'#settings');
        const themeButton = button(lang === 'en' ? 'Dark mode' : 'Modo oscuro');
        if ((await themeButton.getAttribute('aria-pressed')) !== String(theme === 'dark')) await themeButton.click();
        await page.reload();
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
        for (const width of [320,360,375,390,400,430,768,1024,1440]) {
          await page.setViewportSize({width,height:800});
          for (let index=0;index<routes.length;index++) {
            await page.goto(base+'#'+routes[index]);
            await page.getByRole('heading',{name:names[lang][index],exact:true,level:1}).waitFor();
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),`${lang}/${theme}/${width}/${routes[index]}`);
            if (index === 0) {
              const art = await page.locator('.hero-art').boundingBox();
              const copy = await page.locator('.hero-copy').boundingBox();
              assert.ok(art.x >= copy.x+copy.width-1 || art.y >= copy.y+copy.height-1,`mascot overlaps at ${width}`);
            }
          }
        }
      }
    }
    await page.setViewportSize({width:320,height:560});
    await page.locator('header').getByRole('button',{name:'Registro manual',exact:true}).click();
    await page.getByRole('dialog',{name:'Registro manual'}).waitFor();
    await page.getByRole('group',{name:'Tipo de heces de Bristol'}).waitFor();
    await button('Guardar registro').click();
    await page.getByText('Elige un tipo de Bristol o No puedo identificarlo.').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(),0);
  });
});

test('Zen Corner supports start, pause, resume, stop and reduced motion', async () => {
  await scenario(async ({page,button,nav}) => {
    await nav('Zen Corner').click();

    await button('Start · Relaxing Breathing').click();
    await page.getByText('Inhale · 4 s').waitFor();
    await button('Pause').click();
    const clock = await page.getByRole('timer').textContent();
    await page.waitForTimeout(1100);
    assert.equal(await page.getByRole('timer').textContent(),clock);
    await button('Resume').click();
    await button('Stop').click();

    await button('Start · Progressive Muscle Relaxation').click();
    await page.getByText('Let your shoulders settle.').waitFor();
    await button('Stop').click();

    await button('Start · Mindful Breathing').click();
    await page.getByText('Notice what you can hear.').waitFor();
    assert.equal(await page.locator('.zen-orb').evaluate(el => getComputedStyle(el).transitionDuration),'0s');
  },{reducedMotion:'reduce'});
});

test('two tabs starting and finishing together keep one session and one journal entry', async () => {
  await scenario(async ({page,context}) => {
    const other = await context.newPage();
    await other.goto(base);
    const tabs = [page,other];
    const click = (tab,name) => tab.getByRole('button',{name,exact:true}).click();
    for (const tab of tabs) {
      await click(tab,'Start a poop');
      await tab.locator('#start-form').getByRole('radio',{name:'Good',exact:true}).check();
    }
    await Promise.all(tabs.map(tab => tab.locator('#start-form').evaluate(form => form.requestSubmit())));
    await Promise.all(tabs.map(tab => tab.getByRole('timer').waitFor()));
    const first = await page.evaluate(key => JSON.parse(localStorage.getItem(key)),activeKey);
    await other.reload();
    assert.equal(await other.evaluate(key => JSON.parse(localStorage.getItem(key)).id,activeKey),first.id);
    for (const tab of tabs) {
      const finish = tab.getByRole('button',{name:/^(Finish poop|Save check-in)$/});
      await finish.click();
      const form = tab.locator('#entry-form');
      await radio(form,'Mood after','Good').check();
      await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
    }
    await Promise.all(tabs.map(tab => tab.locator('#entry-form').evaluate(form => form.requestSubmit())));
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key) ?? '[]').length === 1,key);
    await other.waitForFunction(key => JSON.parse(localStorage.getItem(key) ?? '[]').length === 1,key);
    assert.deepEqual(await other.evaluate(key => JSON.parse(localStorage.getItem(key)).map(entry => entry.id),key),[first.id]);
  });
});

test('ambient audio starts silent, loops independently, switches among all sixteen tracks, and supports transport', async () => {
  await scenario(async ({page,button,nav}) => {
    const media = [];
    page.on('request',req => {
      if (req.url().includes('/audio/')) media.push(req.url().split('/').pop());
    });
    await page.addInitScript(() => {
      window.audioStarts = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.audioStarts.push({loop:this.loop,offset:args[1],duration:this.buffer.duration});
        return start.apply(this,args);
      };
    });
    await page.reload();
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    await page.getByRole('checkbox',{name:'Play soundtrack for quick practices',exact:true}).uncheck();
    const status = page.locator('#zen-audio-status');
    await status.getByText('Audio stopped').waitFor();

    await button('Start · Relaxing Breathing').click();
    await page.getByRole('timer').waitFor();
    await button('Stop').click();
    assert.deepEqual(media,[]);
    assert.deepEqual(await page.evaluate(() => window.audioStarts),[]);
    const track = page.getByLabel('Soundscape',{exact:true});
    assert.equal(await track.locator('option').count(),16);
    await track.selectOption('sacred-rain');
    await button('Play audio').click();
    await status.getByText('Ambient audio playing').waitFor();
    assert.equal(await page.getByRole('timer').count(),0);
    const getStarts = () => page.evaluate(() => window.audioStarts);
    const [first] = await getStarts();
    assert.equal(first.loop,true);
    assert.equal(first.offset,0);
    assert.ok(first.duration >= 60);
    await button('Pause audio').click();
    await status.getByText('Audio paused').waitFor();
    await button('Play audio').click();
    await status.getByText('Ambient audio playing').waitFor();
    assert.ok((await getStarts()).at(-1).offset > 0);
    for (const file of ['rainy-window','forest-rain','midnight-storm','natural-release','let-it-flow','sacred-river','cozy-fire','inner-peace','throne-symphony','bamboo-spirit','deep-zen','deep-space','japanese-garden','brown-noise','soft-wind']) {
      const loaded = page.waitForResponse(response => response.url().endsWith(file+'.mp3'));
      await track.selectOption(file);
      assert.equal((await loaded).ok(),true);
      await status.getByText('Ambient audio playing').waitFor();
      const playing = (await getStarts()).at(-1);
      assert.equal(playing.loop,true);
      assert.equal(playing.offset,0);
      assert.ok(playing.duration >= 40,file);
    }
    await button('Stop audio').click();
    await status.getByText('Audio stopped').waitFor();
    await button('Play audio').click();
    await status.getByText('Ambient audio playing').waitFor();
    assert.equal((await getStarts()).at(-1).offset,0);
    const count = (await getStarts()).length;
    await nav('Overview').click();
    await nav('Zen Corner').click();
    await status.getByText('Ambient audio playing').waitFor();
    assert.equal((await getStarts()).length,count);
    assert.equal(new Set(media).size,16);
  });
});

test('audio preferences persist separately, while muted playback and reload stay silent', async () => {
  await scenario(async ({page,button,nav}) => {
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    const music = page.getByRole('slider',{name:'Ambient volume'});
    const effects = page.getByRole('slider',{name:'Sound effects volume'});
    const effectToggle = page.getByRole('checkbox',{name:'Meditation and journal sounds'});
    const fart = page.getByRole('checkbox',{name:/Fart sound/});
    assert.equal(await effectToggle.isChecked(),false);
    assert.equal(await fart.isChecked(),false);
    await music.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    assert.equal(await effects.inputValue(),'45');
    await effects.focus();
    await page.keyboard.press('End');
    assert.equal(await music.inputValue(),'1');
    await effectToggle.check();
    await fart.check();
    await page.getByLabel('Soundscape',{exact:true}).selectOption('inner-peace');
    await button('Mute audio').click();
    const media = [];
    page.on('request',req => { if (req.url().includes('/audio/')) media.push(req.url()); });
    await page.reload();
    await page.locator('.zen-audio-settings summary').click();
    assert.equal(await button('Mute audio').getAttribute('aria-pressed'),'true');
    assert.equal(await page.getByLabel('Soundscape',{exact:true}).inputValue(),'inner-peace');
    assert.equal(await music.inputValue(),'1');
    assert.equal(await effects.inputValue(),'100');
    assert.ok(await effectToggle.isChecked());
    assert.ok(await fart.isChecked());

    await button('Start · Relaxing Breathing').click();
    assert.deepEqual(media,[]);
    await button('Stop').click();
    await page.locator('#language').selectOption('es');
    await page.getByRole('heading',{name:'Paisajes sonoros',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Silenciar audio'}).getAttribute('aria-pressed'),'true');
    assert.equal(await page.getByLabel('Ambiente sonoro',{exact:true}).inputValue(),'inner-peace');
  },{viewport:{width:360,height:800},hasTouch:true,isMobile:true});
});

test('enabled effects play on meditation transitions and journal saves, with comic audio separately opt-in', async () => {
  await scenario(async ({page,button,nav,form}) => {
    await page.addInitScript(() => {
      window.cueDurations = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.cueDurations.push(this.buffer.duration.toFixed(2));
        return start.apply(this,args);
      };
    });
    // Install before loading the app so intervals and performance.now share a
    // clock. Network/decode latency must not push cues past their phase.
    await page.clock.install({time:new Date('2026-03-01T10:00:00Z')});
    await page.reload();
    await page.clock.pauseAt(new Date('2026-03-01T10:01:00Z'));
    const media = [];
    page.on('request',req => {
      if (req.url().includes('/audio/')) media.push(req.url().split('/').pop());
    });
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    await page.getByRole('checkbox',{name:'Meditation and journal sounds'}).check();
    const cue = file => page.waitForResponse(response => response.url().endsWith('/audio/'+file+'.mp3'));
    let sound = cue('start');

    await button('Start · Relaxing Breathing').click();
    assert.equal((await sound).ok(),true);
    await page.waitForFunction(()=>window.cueDurations.includes('1.10'),null,{polling:50});
    sound = cue('exhale');
    await page.clock.fastForward(4250);
    assert.equal((await sound).ok(),true);
    await page.waitForFunction(()=>window.cueDurations.includes('0.52'),null,{polling:50});
    sound = cue('inhale');
    await page.clock.fastForward(6000);
    assert.equal((await sound).ok(),true);
    sound = cue('complete');
    await page.clock.fastForward(53000);
    assert.equal((await sound).ok(),true);
    await page.clock.resume();
    const entry = async () => {
      await page.locator('header').getByRole('button',{name:'Manual log',exact:true}).click();
      await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
      await button('Save entry').click();
      await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).click();
    };
    sound = cue('save');
    await entry();
    assert.equal((await sound).ok(),true);
    assert.ok(!media.includes('fart.mp3'));
    await page.locator('.zen-audio-settings summary').click();
    await page.getByRole('checkbox',{name:/Fart sound/}).check();
    sound = cue('fart');
    await entry();
    assert.equal((await sound).ok(),true);
    await page.waitForFunction(() => window.cueDurations.includes('0.62'));
    const played = await page.evaluate(() => window.cueDurations);
    for (const duration of ['1.10','0.52','1.60','0.46','0.62']) assert.ok(played.includes(duration),duration);
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).length,key),2);
  });
});

test('decode failure is recoverable and a stopped load cannot restart playback', async () => {
  await scenario(async ({page,button,nav}) => {
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    await page.getByRole('checkbox',{name:'Play soundtrack for quick practices',exact:true}).uncheck();
    await page.getByLabel('Soundscape',{exact:true}).selectOption('sacred-rain');
    const url = '**/audio/sacred-rain.mp3';
    await page.route(url, route => route.fulfill({status:200,contentType:'audio/mpeg',body:'invalid media'}));
    await button('Play audio').click();
    await page.locator('#zen-audio-error').getByText('Audio could not play. Try again or continue in silence.').waitFor();

    await button('Start · Progressive Muscle Relaxation').click();
    await page.getByRole('timer').waitFor();
    await button('Stop').click();
    await page.unroute(url);
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    let started;
    const startedLoading = new Promise(resolve => { started = resolve; });
    await page.route(url,async route => {
      started();
      await hold;
      await route.continue();
    });
    await button('Play audio').click();
    await startedLoading;
    await button('Stop audio').click();
    const response = page.waitForResponse(url);
    release();
    assert.equal((await response).ok(),true);
    await page.locator('#zen-audio-status').getByText('Audio stopped').waitFor();
    await button('Play audio').click();
    await page.locator('#zen-audio-status').getByText('Ambient audio playing').waitFor();
  });
});

test('global audio keeps one transport across routes and restores position after a guided meditation', async () => {
  await scenario(async ({page,button,nav}) => {
    await page.addInitScript(() => {
      window.loops = [];
      const start = AudioBufferSourceNode.prototype.start;
      const stop = AudioBufferSourceNode.prototype.stop;
      const entries = new WeakMap();
      AudioBufferSourceNode.prototype.start = function (at,offset) {
        if (this.loop) {
          const record = {at,offset,duration:this.buffer.duration};
          window.loops.push(record);
          entries.set(this,record);
        }
        return start.apply(this,arguments);
      };
      AudioBufferSourceNode.prototype.stop = function (at) {
        if (entries.has(this)) entries.get(this).stop = at;
        return stop.apply(this,arguments);
      };
    });
    await page.reload();
    await page.locator('#global-audio summary').click();
    assert.equal(await page.getByLabel('Background soundtrack').inputValue(),'inner-peace');
    assert.equal(await page.getByLabel('Background volume').inputValue(),'15');
    assert.deepEqual(await page.evaluate(() => window.loops),[]);
    await button('Play background').click();
    const global = page.locator('#global-audio');
    await global.getByText('Ambient audio playing').waitFor();
    for (const route of ['Journal','Insights','Settings','Zen Corner']) await nav(route).click();
    assert.equal(await page.evaluate(() => window.loops.length),1);
    await page.locator('.zen-audio-settings summary').click();
    assert.equal(await page.getByLabel('Ambient volume').inputValue(),'25');
    await page.getByRole('checkbox',{name:'Play soundtrack when meditation starts'}).check();
    await button('Choose meditation · Let That Shit Go').click();
    await button('Begin meditation').click();
    const status = page.locator('#zen-audio-status');
    await status.getByText('Ambient audio playing').waitFor();
    assert.equal(await page.evaluate(() => window.loops.length),2);
    await button('Pause').click();
    await status.getByText('Audio paused').waitFor();
    await button('Resume').click();
    await status.getByText('Ambient audio playing').waitFor();
    await page.getByLabel('Meditation soundtrack',{exact:true}).selectOption('cozy-fire');
    await status.getByText('Ambient audio playing').waitFor();
    await button('Stop').click();
    await global.getByText('Ambient audio playing').waitFor();
    const loops = await page.evaluate(() => window.loops);
    assert.equal(loops.length,5);
    assert.equal(loops.at(-1).duration,loops[0].duration);
    assert.ok(loops.at(-1).offset > 0);
    for (let index=1;index<loops.length;index++) assert.ok(loops[index].at >= loops[index-1].stop);
    await page.reload();
    await page.locator('#global-audio summary').click();
    await global.getByText('Audio stopped').waitFor();
    assert.deepEqual(await page.evaluate(() => window.loops),[]);
  });
});

test('guided meditation supports localized timed scripts, restart, mood recommendation, history, and JSON backup', async () => {
  await scenario(async ({page,button,nav}) => {
    await page.clock.install();
    await nav('Zen Corner').click();
    await page.locator('#zen-recommend').selectOption('anxious');
    await page.locator('#zen-recommendation').getByText('The Sacred Release').waitFor();
    await button('Choose suggested meditation').click();
    assert.equal(await page.locator('#zen-before').inputValue(),'anxious');
    await page.locator('#zen-session-track').selectOption('silent');
    await button('Begin meditation').click();
    await page.locator('.zen-cue').getByText('Find a position that lets you breathe easily.',{exact:false}).waitFor();
    await page.clock.fastForward(18_000);
    await page.locator('.zen-cue').getByText('Notice where you can feel one breath',{exact:false}).waitFor();
    assert.ok(await page.locator('#zen-progress').evaluate(element => element.value) >= 18);
    await button('Restart').click();
    await page.locator('.zen-cue').getByText('Find a position that lets you breathe easily.',{exact:false}).waitFor();
    await page.clock.fastForward(181_000);
    await page.locator('#zen-after').selectOption('happy');
    await button('Done').click();
    await page.locator('.zen-history').first().locator('summary').click();
    const history = page.locator('.zen-history').first();
    await history.getByText('The Sacred Release').waitFor();
    assert.deepEqual(await history.locator('dd').allTextContents(),['1','3','1']);
    await nav('Settings').click();
    const [download] = await Promise.all([page.waitForEvent('download'),button('Export JSON').click()]);
    const data = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.equal(data.entries.length,0);
    assert.equal(data.meditations.length,1);
    assert.equal(data.meditations[0].before,'anxious');
    assert.equal(data.meditations[0].after,'happy');
    await button('Import JSON backup').click();
    await page.getByLabel('Backup file').setInputFiles(await download.path());
    await button('Import backup').click();
    await page.getByText(/Entries imported/).waitFor();
    await nav('Zen Corner').click();
    await page.locator('#language').selectOption('es');
    await page.getByRole('heading',{name:'La descarga emocional',exact:true}).waitFor();
    await page.locator('.zen-history').first().locator('summary').click();
    assert.deepEqual(await page.locator('.zen-history').first().locator('dd').allTextContents(),['1','3','1']);
    await page.getByRole('button',{name:'Eliminar historial de meditación',exact:true}).click();
    await page.getByRole('button',{name:'Eliminar',exact:true}).click();
    await page.getByRole('status').getByText('Historial de meditación eliminado.').waitFor();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('poopzen.meditations.v1'))),[]);
    await page.getByRole('navigation').getByRole('link',{name:'Ajustes',exact:true}).click();
    await page.getByRole('button',{name:'Importar copia JSON',exact:true}).click();
    await page.getByLabel('Archivo de respaldo').setInputFiles(await download.path());
    await page.getByRole('button',{name:'Importar copia',exact:true}).click();
    await page.getByRole('status').getByText(/Registros importados/).waitFor();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('poopzen.meditations.v1'))),data.meditations);
  },{viewport:{width:375,height:800},reducedMotion:'reduce'});
});

test('soundscape preview restores paused global music and does not change saved preferences', async () => {
  await scenario(async ({page,button,nav}) => {
    await page.locator('#global-audio summary').click();
    const global = page.locator('#global-audio');
    await button('Play background').click();
    await global.getByText('Ambient audio playing').waitFor();
    await button('Pause background').click();
    await global.getByText('Audio paused').waitFor();
    await nav('Zen Corner').click();
    await page.locator('.audio-library details').first().locator('summary').click();
    const request = page.waitForResponse(response => response.url().endsWith('/audio/forest-rain.mp3'));
    await button('Preview soundscape · Forest Rain').click();
    assert.equal(await button('Preview soundscape · Forest Rain').getAttribute('aria-pressed'),'true');
    assert.equal((await request).ok(),true);
    await page.locator('#zen-audio-status').getByText('Ambient audio playing').waitFor();
    await nav('Journal').click();
    await global.getByText('Audio paused').waitFor();
    assert.equal(await page.getByLabel('Background soundtrack').inputValue(),'inner-peace');
    await button('Play background').click();
    await global.getByText('Ambient audio playing').waitFor();
  });
});

async function installMusicMeter(page) {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (destination,...args) {
      const connected = connect.call(this,destination,...args);
      // The first connection to the destination is PoopZen's ambient gain bus.
      // Tap it after the volume control and measure rendered samples.
      if (destination instanceof AudioDestinationNode && !window.musicMeter) {
        const meter = this.context.createAnalyser();
        meter.fftSize = 2048;
        connect.call(this,meter);
        const samples = new Float32Array(meter.fftSize);
        window.musicMeter = () => {
          meter.getFloatTimeDomainData(samples);
          return Math.sqrt(samples.reduce((sum,value) => sum + value*value,0) / samples.length);
        };
      }
      return connected;
    };
  });
  await page.reload();
}

test('all guided and quick meditations render actual soundtrack samples while global audio is paused', async () => {
  await scenario(async ({page,button,nav}) => {
    await installMusicMeter(page);
    assert.equal(await page.evaluate(() => typeof window.musicMeter),'undefined');
    await page.locator('#global-audio summary').click();
    await page.getByLabel('Background soundtrack').selectOption('deep-zen');
    await button('Play background').click();
    await page.waitForFunction(() => window.musicMeter?.() > .0005);
    await button('Pause background').click();
    await page.waitForFunction(() => window.musicMeter() < .00001);
    await nav('Zen Corner').click();
    const practices = [
      ['Let That Shit Go','sacred-rain'],
      ['The Emotional Flush','let-it-flow'],
      ['Return to Earth','natural-release'],
      ['Inner Poop Peace','inner-peace'],
      ['The Sacred Release','sacred-river'],
      ['Relaxing Breathing','sacred-river',true],['Progressive Muscle Relaxation','sacred-rain',true],['Mindful Breathing','natural-release',true]
    ];
    for (const [title,track,quick] of practices) {
      if (quick) {
        await button('Start · '+title).click();
      } else {
      await button('Choose meditation · '+title).click();
      assert.equal(await page.getByLabel('Meditation soundtrack',{exact:true}).inputValue(),track);
      const response = page.waitForResponse(item => item.url().endsWith('/audio/'+track+'.mp3'));
      await button('Begin meditation').click();
      assert.equal((await response).ok(),true);
      }
      await page.waitForFunction(() => window.musicMeter() > .0005);
      assert.equal(await page.getByLabel('Meditation soundtrack',{exact:true}).inputValue(),track);
      assert.equal(await page.getByRole('slider',{name:'Meditation volume'}).inputValue(),'25');
      if (title === 'The Sacred Release') {
        // Silence the post-gain output by turning the real volume control down.
        await page.getByRole('slider',{name:'Meditation volume'}).focus();
        await page.keyboard.press('Home');
        await page.waitForFunction(() => window.musicMeter() < .00001);
        await page.keyboard.press('End');
        await page.waitForFunction(() => window.musicMeter() > .0005);
        const switched = page.waitForResponse(item => item.url().endsWith('/audio/cozy-fire.mp3'));
        await page.getByLabel('Meditation soundtrack',{exact:true}).selectOption('cozy-fire');
        assert.equal((await switched).ok(),true);
        await page.locator('#zen-audio-status').getByText('Ambient audio playing',{exact:true}).waitFor();
        const soundtrack = page.getByLabel('Meditation soundtrack',{exact:true});
        await soundtrack.selectOption('silent');
        await page.waitForFunction(() => window.musicMeter() < .00001);
        await soundtrack.selectOption('cozy-fire');
        await page.waitForFunction(() => window.musicMeter() > .0005);
        const volume = page.getByRole('slider',{name:'Meditation volume'});
        await volume.focus();
        await page.keyboard.press('Home');
        for (let step=0;step<25;step++) await page.keyboard.press('ArrowRight');
      }
      await button('Pause').click();
      await page.waitForFunction(() => window.musicMeter() < .00001);
      await button('Resume').click();
      await page.waitForFunction(() => window.musicMeter() > .0005);
      await button('Stop').click();
      await page.waitForFunction(() => window.musicMeter() < .00001);
      await page.locator('#global-audio').getByText('Audio paused',{exact:true}).waitFor();
    }
  });
});

test('legacy saved defaults enable guided audio, while explicit Silence and a saved opt-out stay silent', async () => {
  await scenario(async ({page,button,nav}) => {
    const requests = [];
    page.on('request',req => { if (req.url().includes('/audio/')) requests.push(req.url()); });
    await page.evaluate(() => localStorage.setItem('poopzen.audio.v1',JSON.stringify({autoMeditation:false,musicVolume:30})));
    await page.reload();
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    const toggle = page.getByRole('checkbox',{name:'Play soundtrack when meditation starts',exact:true});
    assert.ok(await toggle.isChecked());
    assert.equal(await page.getByRole('slider',{name:'Ambient volume'}).inputValue(),'30');
    const choose = () => button('Choose meditation · Let That Shit Go').click();
    await choose();
    await page.getByLabel('Meditation soundtrack',{exact:true}).selectOption('silent');
    await button('Begin meditation').click();
    await page.getByRole('timer').waitFor();
    await page.locator('#zen-audio-status').getByText('Audio stopped',{exact:true}).waitFor();
    await button('Stop').click();
    await page.locator('.zen-audio-settings summary').click();
    await toggle.uncheck();
    await page.reload();
    await page.locator('.zen-audio-settings summary').click();
    assert.equal(await toggle.isChecked(),false);
    await choose();
    await button('Begin meditation').click();
    await page.getByRole('timer').waitFor();
    await page.locator('#zen-audio-status').getByText('Audio stopped',{exact:true}).waitFor();
    assert.deepEqual(requests,[]);
  });
});

const meditationKey = 'poopzen.meditations.v1';
function completeBackup() {
  const date = '2026-12-08T10:00:00.000Z';
  return {version:3,entries:[
    synthetic(new Date(date),'bowel',{before:1,mood:3,relief:5,notes:'<b>journal note</b>'}),
    synthetic(new Date(date),'mood-only',{poop:false,type:null,before:2,mood:4,notes:'Mood only'})
  ],meditations:[{id:'completed',practice:'let-go',seconds:60,date,before:'tired',after:'happy'}]};
}

async function verifyBackupRoundTrip(page) {
  const sample = completeBackup();
  await page.goto(base+'#settings');
  await page.evaluate(({key,meditationKey,sample}) => {
    localStorage.setItem(key,JSON.stringify(sample.entries));
    localStorage.setItem(meditationKey,JSON.stringify(sample.meditations));
  },{key,meditationKey,sample});

  const button = name => page.getByRole('button',{name,exact:true});
  async function download(format) {
    const [file] = await Promise.all([page.waitForEvent('download'),button('Export '+format).click()]);
    assert.match(file.suggestedFilename(),new RegExp(`^poopzen-\\d{4}-\\d{2}-\\d{2}\\.${format.toLowerCase()}$`));
    assert.equal(await file.failure(),null);
    return readFile(await file.path(),'utf8');
  }
  const json = await download('JSON');
  const data = JSON.parse(json);
  assert.equal(data.version,3);
  assert.deepEqual(data.meditations,sample.meditations);
  assert.deepEqual(data.entries.map(({id,poop,before,mood}) => [id,poop,before,mood]),
    [['bowel',true,1,3],['mood-only',false,2,4]]);
  const csv = await download('CSV');
  assert.match(csv,/^\uFEFF/);
  assert.match(csv,/"bowel_movement"/);
  assert.match(csv,/"Mood only","mood"/);
  assert.match(csv,/"meditation","let-go","tired","happy"/);

  await page.evaluate(({key,meditationKey}) => {
    localStorage.removeItem(key);
    localStorage.removeItem(meditationKey);
  },{key,meditationKey});
  for (const [added,skipped] of [[2,0],[0,2]]) {
    await button('Import JSON backup').click();
    await page.getByLabel('Backup file').setInputFiles({name:'poopzen.json',mimeType:'application/json',buffer:Buffer.from(json)});
    await button('Import backup').click();
    await page.getByRole('status').getByText(`Entries imported: ${added}. Duplicates skipped: ${skipped}.`).waitFor();
    await page.getByRole('status').getByText(`Meditations imported: ${added ? 1 : 0}. Duplicate meditations skipped: ${skipped ? 1 : 0}.`).waitFor();
    assert.deepEqual(await page.evaluate(({key,meditationKey}) => ({
      entries:JSON.parse(localStorage.getItem(key)),meditations:JSON.parse(localStorage.getItem(meditationKey))
    }),{key,meditationKey}),{entries:data.entries,meditations:data.meditations});
  }
}

for (const [device,options] of [
  ['desktop',{}],
  ['mobile',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]
]) {
  test(`complete JSON and CSV downloads and deduplicated JSON restore on Chromium ${device}`, async () => {
    await scenario(({page}) => verifyBackupRoundTrip(page),options);
  });
}

test('sandboxed preview provides a text backup and restores it without a download', async () => {
  await scenario(async ({page}) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async () => { throw new Error('Denied'); }}});
    });
    await page.route(base+'embed', route => route.fulfill({contentType:'text/html',
      body:'<iframe width="390" height="760" sandbox="allow-scripts allow-same-origin allow-forms" src="/embedded-settings#settings"></iframe>'}));
    await page.route(base+'embedded-settings', route => route.fulfill({contentType:'text/html',
      path:resolve(root,'index.html')}));
    const downloads = [];
    page.on('download',download => downloads.push(download));
    await page.goto(base+'embed');
    const frame = page.frames().find(frame => frame.url().includes('embedded-settings')) ??
      await page.waitForEvent('framenavigated',{predicate:frame => frame.url().includes('embedded-settings')});
    const sample = completeBackup();
    await frame.evaluate(({key,meditationKey,sample}) => {
      localStorage.setItem(key,JSON.stringify(sample.entries));
      localStorage.setItem(meditationKey,JSON.stringify(sample.meditations));
    },{key,meditationKey,sample});
    const button = name => frame.getByRole('button',{name,exact:true});
    await button('Export JSON').click();
    await frame.getByRole('link',{name:'Download file'}).waitFor();
    await frame.getByText('Copy export text',{exact:true}).click();
    const text = frame.getByLabel('Export contents');
    const json = await text.inputValue();
    assert.deepEqual(JSON.parse(json).meditations,sample.meditations);
    await button('Copy text').click();
    assert.deepEqual(await text.evaluate(el => [el.selectionStart,el.selectionEnd]),[0,json.length]);
    assert.deepEqual(downloads,[]);
    await frame.evaluate(({key,meditationKey}) => {
      localStorage.removeItem(key);
      localStorage.removeItem(meditationKey);
    },{key,meditationKey});
    await button('Import JSON backup').click();
    await frame.getByLabel('Or paste JSON backup text').fill(json);
    await button('Import backup').click();
    await frame.getByText('Entries imported: 2. Duplicates skipped: 0.').waitFor();
    assert.deepEqual(await frame.evaluate(key => JSON.parse(localStorage.getItem(key)),meditationKey),sample.meditations);
  });
});

if (process.env.POOPZEN_TEST_WEBKIT === '1') {
  test('complete backup downloads and restore on WebKit desktop and mobile', async () => {
    const engine = await webkit.launch();
    try {
      for (const options of [{},{viewport:{width:390,height:844},hasTouch:true,isMobile:true}]) {
        const page = await engine.newPage(options);
        try { await verifyBackupRoundTrip(page); }
        finally { await page.context().close(); }
      }
    } finally { await engine.close(); }
  });
}

test('privacy and About pages are directly readable without scripts, storage, or a sign-in', async () => {
  await scenario(async ({page}) => {
    await page.setViewportSize({width:320,height:780});
    await page.goto(base+'privacy.html#privacy-es');
    await page.getByRole('heading',{name:'Política de privacidad',exact:true}).waitFor();
    assert.equal(await page.locator('#privacy-es').getAttribute('lang'),'es');
    assert.equal(await page.locator('#privacy-en').getAttribute('lang'),'en');
    for (const [section,headings] of [
      ['privacy-en',['Export your data','Delete your data','Medical disclaimer']],
      ['privacy-es',['Exportar tus datos','Eliminar tus datos','Aviso médico']]
    ]) {
      for (const name of headings) await page.locator('#'+section).getByRole('heading',{name,exact:true}).waitFor();
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(base+'about.html#audio-credits');
    const credits = page.locator('#audio-credits');
    await credits.getByRole('heading',{name:/Audio credits/}).waitFor();
    assert.equal(await credits.locator('.credits-list dt').count(),16);
    const attributions = await credits.textContent();
    for (const name of ['Gravity Sound','cori','stephan','DivyaCM','Luftrum','jackthemurray',
      'Glaneur de sons','Valera N. Trubin','MusicLFiles','Kevin MacLeod','Antti Luode']) {
      assert.ok(attributions.includes(name),name);
    }
    const manifest = await readFile(resolve(root,'audio/LICENSE.txt'),'utf8');
    const creditsLinks = await credits.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    for (const source of new Set(manifest.match(/https:\/\/[^\s]+/g))) assert.ok(creditsLinks.includes(source),source);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('script').count(),0);
  },{javaScriptEnabled:false});
});

test('release information is linked from the app footer, Settings, and Zen Corner', async () => {
  await scenario(async ({page,nav}) => {
    const footer = page.locator('footer');
    assert.equal(await footer.getByRole('link',{name:'Privacy policy',exact:true}).getAttribute('href'),'privacy.html');
    await nav('Settings').click();
    await page.locator('#language').selectOption('es');
    assert.equal(await page.locator('#page').getByRole('link',{name:'Política de privacidad',exact:true}).getAttribute('href'),'privacy.html');
    await page.getByRole('navigation').getByRole('link',{name:'Rincón Zen',exact:true}).click();
    const credits = page.getByRole('link',{name:'Créditos de audio',exact:true});
    const [about] = await Promise.all([page.waitForEvent('popup'),credits.click()]);
    await about.locator('#audio-credits').getByRole('heading',{name:/Créditos de audio/}).waitFor();
    assert.ok(page.url().endsWith('#zen'));
  });
});

test('Android bridge saves full backups, retries with the native picker and handles Back and backgrounding', async () => {
  await scenario(async ({page,button,nav}) => {
    await observeSpeech(page);
    await page.addInitScript(() => {
      window.androidCalls = [];
      window.Capacitor = {
        getPlatform: () => 'android',
        nativePromise: async (plugin,method,data) => {
          window.androidCalls.push({plugin,method,data});
          return {saved:true};
        }
      };
    });
    await page.reload();
    await nav('Settings').click();
    const sample = completeBackup();
    await page.evaluate(({key,meditationKey,sample}) => {
      localStorage.setItem(key,JSON.stringify(sample.entries));
      localStorage.setItem(meditationKey,JSON.stringify(sample.meditations));
    },{key,meditationKey,sample});
    await button('Export JSON').click();
    await page.getByText('Backup file saved.',{exact:true}).waitFor();
    const first = await page.evaluate(() => window.androidCalls.filter(call => call.plugin === 'BackupFiles'));
    assert.equal(first.length,1);
    assert.match(first[0].data.filename,/\.json$/);
    assert.deepEqual(JSON.parse(first[0].data.content).meditations,sample.meditations);
    await page.getByRole('link',{name:'Download file',exact:true}).click();
    await button('Export CSV').click();
    await page.waitForFunction(() => window.androidCalls.some(call => call.data?.filename?.endsWith('.csv')));
    const csv = await page.evaluate(() => window.androidCalls.find(call => call.data?.filename?.endsWith('.csv')).data.content);
    assert.match(csv,/^\uFEFF/);
    assert.match(csv,/"meditation","let-go","tired","happy"/);

    await button('Import JSON backup').click();
    assert.equal(await page.evaluate(() => window.dispatchEvent(new Event('poopzen-native-back',{cancelable:true}))),false);
    assert.equal(await page.getByRole('dialog').count(),0);
    await nav('Zen Corner').click();
    await button('Choose meditation · Let That Shit Go').click();
    await page.getByLabel('Meditation soundtrack',{exact:true}).selectOption('silent');
    await page.locator('#zen-voice').selectOption('female');
    await button('Begin meditation').click();
    await page.waitForFunction(()=>clips.length===1);
    await page.waitForFunction(()=>androidCalls.some(c=>c.plugin==='PracticeScreen'&&c.data.active));
    await page.evaluate(() => window.dispatchEvent(new Event('poopzen-native-pause')));
    await page.waitForFunction(()=>androidCalls.filter(c=>c.plugin==='PracticeScreen').at(-1)?.data.active===false);
    await button('Resume').waitFor();
    assert.ok(await page.evaluate(()=>clips[0].stopped));
    await page.evaluate(() => window.dispatchEvent(new Event('poopzen-native-resume')));
    await button('Resume').click();
    await page.waitForFunction(()=>clips.length===2);
    await button('Stop').click();
    assert.ok(await page.evaluate(()=>clips[1].stopped));
    assert.ok(await page.locator('html').evaluate(element => element.classList.contains('native-android')));
  },{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
});

test('all guided and quick soundtracks produce audio with global music playing, across restart and natural completion', async () => {
  await scenario(async ({page,button,nav}) => {
    await installMusicMeter(page);
    await page.clock.install();
    await page.locator('#global-audio summary').click();
    await page.getByLabel('Background soundtrack').selectOption('deep-zen');
    await button('Play background').click();
    const audible = () => page.waitForFunction(() => window.musicMeter() > .0005);
    const silent = () => page.waitForFunction(() => window.musicMeter() < .00001);
    await audible();
    await nav('Zen Corner').click();
    const sessions = [
      ['Let That Shit Go','sacred-rain',120],['The Emotional Flush','let-it-flow',300],
      ['Return to Earth','natural-release',300],['Inner Poop Peace','inner-peace',600],
      ['The Sacred Release','sacred-river',180],['The Quiet Mind','japanese-garden',300],['A Moment of Nothing','soft-wind',600],['The Midnight Throne','brown-noise',600],['Relaxing Breathing','sacred-river',60,true],
      ['Progressive Muscle Relaxation','sacred-rain',180,true],['Mindful Breathing','natural-release',60,true],
      ['Box Breathing','deep-space',60,true],['Grounding 5-4-3-2-1','forest-rain',180,true],['Body Scan','inner-peace',300,true]
    ];
    for (const [title,track,seconds,quick] of sessions) {
      if (quick) {
        await button('Start · '+title).click();
      } else {
        await button('Choose meditation · '+title).click();
        await button('Begin meditation').click();
      }
      const status = page.locator('#zen-audio-status');
      await status.getByText('Ambient audio playing',{exact:true}).waitFor();
      assert.equal(await page.getByLabel('Meditation soundtrack',{exact:true}).inputValue(),track);
      await button('Pause').click();
      await silent();
      await button('Resume').click();
      await audible();
      if (title === 'Let That Shit Go') {
        await button('Restart').click();
        await status.getByText('Ambient audio playing',{exact:true}).waitFor();
        await audible();
      }
      await page.clock.fastForward((seconds+1)*1000);
      await page.getByRole('timer').waitFor({state:'hidden'});
      await page.locator('#global-audio').getByText('Ambient audio playing',{exact:true}).waitFor();
      if (!quick) await button('Done').click();
      await audible();
    }
  });
});

test('switching practices during a pending load discards stale audio and Resume retries a failed soundtrack', async () => {
  await scenario(async ({page,button,nav}) => {
    await installMusicMeter(page);
    await nav('Zen Corner').click();
    let release;
    let requested;
    const pending = new Promise(resolve => { requested = resolve; });
    const hold = new Promise(resolve => { release = resolve; });
    const river = '**/audio/sacred-river.mp3';
    await page.route(river,async route => {
      requested();
      await hold;
      await route.continue();
    });
    try {
      await button('Choose meditation · The Sacred Release').click();
      await button('Begin meditation').click();
      await pending;
      await button('Stop').click();
      await button('Start · Progressive Muscle Relaxation').click();
      await page.waitForFunction(() => window.musicMeter() > .0005);
    } finally { release(); }
    assert.equal(await page.getByLabel('Meditation soundtrack',{exact:true}).inputValue(),'sacred-rain');
    await button('Stop').click();
    await page.unroute(river);
    await page.route('**/audio/let-it-flow.mp3',route => route.fulfill({status:200,body:'invalid audio'}));
    await button('Choose meditation · The Emotional Flush').click();
    await button('Begin meditation').click();
    await page.locator('#zen-audio-error').getByText(/Audio could not play/).waitFor();
    await page.unroute('**/audio/let-it-flow.mp3');
    await button('Pause').click();
    await button('Resume').click();
    await page.waitForFunction(() => window.musicMeter() > .0005);
  });
});

test('manual and timed locations survive edits and backups, and geography respects locale and filters', async () => {
  await scenario(async ({page,button,nav,form}) => {
    await page.evaluate(({key,entry}) => localStorage.setItem(key,JSON.stringify([entry])),
      {key,entry:synthetic(new Date(Date.now()-6*3600000),'legacy')});
    await page.reload();
    await page.locator('header').getByRole('button',{name:'Manual log',exact:true}).click();
    const location = form.getByLabel('Location (optional)');
    assert.equal(await location.inputValue(),'');
    await location.selectOption('home');
    await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
    await button('Save entry').click();
    await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).click();
    await button('Start a poop').click();
    await page.locator('#start-form').getByRole('radio',{name:'Good',exact:true}).check();
    await button('Start timer').click();
    await button('Finish poop').click();
    await location.selectOption('other');
    await form.getByLabel('Custom location').fill('<Pier>');
    await radio(form,'Mood after','Good').check();
    await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
    await page.waitForFunction(activeKey => JSON.parse(localStorage.getItem(activeKey)).draft?.locationText === '<Pier>',activeKey);
    await page.reload();
    await button('Save check-in').click();
    await form.getByLabel('Custom location').waitFor();
    assert.equal(await form.getByLabel('Custom location').inputValue(),'<Pier>');
    await button('Save entry').click();
    const alert = page.getByRole('dialog',{name:'Gut Health Check'});
    await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).click();
    await alert.getByText(/You've logged 3 or more bowel movements/).waitFor();
    await button('Got it').click();

    await nav('Journal').click();
    const timed = page.getByRole('listitem').filter({hasText:'<Pier>'});
    await timed.getByRole('button',{name:'Edit entry'}).click();
    await form.getByLabel('Custom location').fill('Pier 9');
    await button('Save entry').click();
    await page.getByText(/Location: Pier 9/).waitFor();
    await nav('Insights').click();
    const geo = page.getByRole('region',{name:'Poop Geography'});
    await geo.getByText('Records without a location: 1').waitFor();
    await geo.getByText('Distinct locations: 2').waitFor();
    assert.equal(await geo.getByText('1 · 50%',{exact:true}).count(),2);
    await geo.getByLabel('Location history period').selectOption('0');
    await nav('Settings').click();
    assert.equal(await page.locator('#inactivity-enabled').count(),0);
    await page.getByLabel('Gut Health Check alerts').uncheck();
    await page.reload();
    assert.equal(await page.getByLabel('Gut Health Check alerts').isChecked(),false);
    for (const [format,expected] of [['JSON',/"locationText":\s*"Pier 9"/],['CSV',/"Pier 9"/]]) {
      const [file] = await Promise.all([page.waitForEvent('download'),button('Export '+format).click()]);
      const contents = await readFile(await file.path(),'utf8');
      assert.match(contents,expected);
      if (format === 'JSON') {
        await button('Import JSON backup').click();
        await page.getByLabel('Backup file').setInputFiles({name:'locations.json',mimeType:'application/json',buffer:Buffer.from(contents)});
        await button('Import backup').click();
        await page.getByText('Entries imported: 0. Duplicates skipped: 3.').waitFor();
      }
    }
    await button('Dark mode').click();
    await page.locator('#language').selectOption('es');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.locator('nav [data-page="insights"]').click();
    await page.getByRole('heading',{name:'Geografía de tus idas al baño'}).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
  },{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
});

test('Android reminder is opt-in and reflects permission, language, resume and opt-out through the native bridge', async () => {
  await scenario(async ({page,nav}) => {
    await page.addInitScript(() => {
      window.allowedNotifications = false;
      window.reminderEnabled = false;
      window.reminderLanguage = '';
      window.Capacitor = {
        getPlatform: () => 'android',
        nativePromise: async (plugin,method,data) => {
          if (plugin !== 'InactivityReminder') return {};
          if (method === 'sync') window.reminderLanguage = data.language;
          if (method === 'setEnabled') window.reminderEnabled = data.enabled && window.allowedNotifications;
          return {enabled:window.reminderEnabled && window.allowedNotifications};
        }
      };
    });
    await page.reload();
    await nav('Settings').click();
    const reminder = page.locator('#inactivity-enabled');
    assert.equal(await reminder.isChecked(),false);
    await reminder.click();
    await page.getByText('Allow notifications in Android settings to enable the reminder.').waitFor();
    assert.equal(await reminder.isChecked(),false);
    await page.evaluate(() => { window.allowedNotifications = true; });
    await reminder.click();
    await page.waitForFunction(() => document.querySelector('#inactivity-enabled').checked);
    await page.locator('#language').selectOption('es');
    await page.getByLabel('Recordatorio tras 24 horas de inactividad').waitFor();
    await page.waitForFunction(() => window.reminderLanguage === 'es');
    await page.evaluate(() => {
      window.allowedNotifications = false;
      window.dispatchEvent(new Event('poopzen-native-resume'));
    });
    await page.waitForFunction(() => !document.querySelector('#inactivity-enabled').checked);
    await page.evaluate(() => {
      window.allowedNotifications = true;
      window.dispatchEvent(new Event('poopzen-native-resume'));
    });
    await page.waitForFunction(() => document.querySelector('#inactivity-enabled').checked);
    await reminder.click();
    await page.waitForFunction(() => !window.reminderEnabled && !document.querySelector('#inactivity-enabled').disabled);
  },{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
});

test('Wisdom opens immediately for new bowel logs, survives reloads, handles missing images and excludes private share data', async () => {
  await scenario(async ({page,button,nav,form}) => {
    await page.addInitScript(() => {
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      window.sharedCardText = [];
      CanvasRenderingContext2D.prototype.fillText = function (text,...args) {
        window.sharedCardText.push(text);
        return fillText.call(this,text,...args);
      };
      Object.defineProperty(navigator,'canShare',{value:() => false,configurable:true});
    });
    await page.reload();
    const reward = page.locator('#recap-dialog');
    async function saveBowel(notes) {
      await page.locator('header').getByRole('button',{name:'Manual log',exact:true}).click();
      await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
      await form.locator('#entry-notes').fill(notes);
      await button('Save entry').click();
      await reward.waitFor();
    }
    await page.evaluate(() => localStorage.setItem('poopzen.wisdom-decks.v1',JSON.stringify({images:{queue:['91281949']}})));
    await saveBowel('PRIVATE-TEST-JOURNAL-ENTRY');
    const caesar = require('../wisdom/images.json').find(image => image.id === '91281949');
    assert.equal(await reward.locator('#wisdom-license').getAttribute('href'),caesar.licenseUrl);
    assert.equal(await reward.locator('#wisdom-image-credit').getAttribute('href'),caesar.source);
    const original = {
      img:await page.locator('#wisdom-image').getAttribute('src'),
      quote:await page.locator('#wisdom-quote').textContent()
    };
    assert.ok(original.img && original.quote);
    await page.locator('#wisdom-image').waitFor();
    const done = reward.getByRole('button',{name:'Continue',exact:true});
    assert.ok(await done.isEnabled());
    const [download] = await Promise.all([page.waitForEvent('download'),reward.getByRole('button',{name:'Share this wisdom'}).click()]);
    assert.equal(download.suggestedFilename(),'poopzen-wisdom.png');
    assert.equal((await readFile(await download.path())).subarray(1,4).toString(),'PNG');
    const text = (await page.evaluate(() => window.sharedCardText)).join(' ');
    for (const part of [caesar.author,'CC BY 2.0',caesar.source,caesar.licenseUrl,'Resized and converted to WebP.']) {
      assert.ok(text.replaceAll(' ','').includes(part.replaceAll(' ','')),part);
    }
    assert.ok(text.includes(original.quote));
    assert.ok(!text.includes('PRIVATE-TEST-JOURNAL-ENTRY'));
    await done.click();

    await page.reload();
    await page.route('**/wisdom/images/*.webp', route => route.fulfill({status:200,contentType:'image/webp',body:'invalid image'}));
    await saveBowel('Second test entry');
    assert.notEqual(await page.locator('#wisdom-image').getAttribute('src'),original.img);
    assert.notEqual(await page.locator('#wisdom-quote').textContent(),original.quote);
    await page.getByText('Image unavailable.',{exact:true}).waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('#wisdom-image');
      return image.complete && image.naturalWidth === 0 && image.hidden;
    });
    await done.click();
    assert.ok(!await reward.isVisible());

    await nav('Journal').click();
    await page.locator('[data-action="edit"]').first().click();
    await form.locator('#entry-notes').fill('Edited test entry');
    await button('Save entry').click();
    await page.getByText('Edited test entry',{exact:true}).waitFor();
    assert.ok(!await reward.isVisible());
    await nav('Settings').click();
    await page.getByRole('heading',{name:'Settings',exact:true}).waitFor();
    assert.equal(await page.locator('#page').getByText(/words of shitdom/i).count(),1); // The version label.
  },{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
});

test('Spanish Wisdom in dark mode keeps Continue in view on a small screen and uses the Android share bridge', async () => {
  await scenario(async ({page}) => {
    await page.addInitScript(() => {
      localStorage.setItem('poopzen.language.v1','es');
      localStorage.setItem('poopzen.theme.v1','dark');
      localStorage.setItem('poopzen.wisdom-decks.v1',JSON.stringify({images:{queue:['19005805']},quotes:{queue:['q-101']}}));
      const paint = CanvasRenderingContext2D.prototype.fillText;
      window.cardLines = [];
      CanvasRenderingContext2D.prototype.fillText = function(text,...args) {
        window.cardLines.push(text);
        return paint.call(this,text,...args);
      };
      window.Capacitor = {
        getPlatform: () => 'android',
        async nativePromise(plugin,method,data) {
          if (plugin === 'WisdomShare') window.shareCall = {method,data};
          return {};
        }
      };
    });
    await page.reload();
    await page.locator('header [data-action="add"]').click();
    await page.locator('#entry-form input[name="type"][value="0"]').check();
    await page.locator('#entry-form [type="submit"]').click();
    const reward = page.getByRole('dialog',{name:'Sabiduría de mierda'});
    await reward.getByText('Lo pedí sin cebolla.').waitFor();
    await reward.locator('#wisdom-image').waitFor();
    await reward.getByText(/J. Michael Lockhart/).waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    const next = reward.getByRole('button',{name:'Continuar',exact:true});
    const box = await next.boundingBox();
    assert.ok(box && box.y + box.height <= 568);
    await reward.getByRole('button',{name:'Compartir esta sabiduría'}).click();
    const call = await page.waitForFunction(() => window.shareCall).then(handle => handle.jsonValue());
    const painted = await page.evaluate(()=>window.cardLines.join(''));
    assert.ok(painted.includes('J. Michael Lockhart / USFWS'));
    assert.ok(painted.includes('https://creativecommons.org/licenses/by/2.0/'));
    assert.ok(painted.includes('Imagen redimensionada y convertida a WebP.'));
    assert.equal(call.method,'share');
    assert.deepEqual(Object.keys(call.data),['png']);
    assert.equal(Buffer.from(call.data.png,'base64').subarray(1,4).toString(),'PNG');
    await next.click();
    assert.equal(await reward.isVisible(),false);
  },{viewport:{width:320,height:568},hasTouch:true,isMobile:true});
});

test('a failed wisdom catalog load leaves the journal, fallback reward and Continue working', async () => {
  await scenario(async ({page,form,button}) => {
    await page.route('**/wisdom-data.js',route => route.fulfill({
      contentType:'text/javascript',body:'throw new Error("test catalog failure");'
    }));
    await page.reload();
    await page.locator('header [data-action="add"]').click();
    await form.getByRole('radio',{name:'Unable to identify',exact:true}).check();
    await button('Save entry').click();
    const reward = page.getByRole('dialog',{name:'Words of Shitdom'});
    await reward.getByText('The minutes of this meeting are unavailable.',{exact:true}).waitFor();
    await reward.getByRole('button',{name:'Continue',exact:true}).click();
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).length,key),1);
  });
});

test('stale edits and delete confirmations cannot overwrite a newer journal record',async () => {
  await scenario(async ({page,button,nav,form}) => {
    const write = notes => page.evaluate(({key,item}) => localStorage.setItem(key,JSON.stringify([item])),
      {key,item:synthetic(new Date(),'shared',{notes})});
    await write('original');
    await page.reload();
    await nav('Journal').click();
    await button('Edit entry').click();
    await form.getByLabel('Notes').fill('mine');
    await write('newer');
    await button('Save entry').click();
    await form.getByText(/changed elsewhere/).waitFor();
    assert.equal(await form.getByLabel('Notes').inputValue(),'mine');
    await form.getByText('Cancel').click();
    await button('Delete entry').click();
    await page.locator('#confirm-submit').click();
    await page.locator('#confirm-error').getByText(/changed elsewhere/).waitFor();
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0].notes,key),'newer');
  });
});

test('catalog waits for a new registration and Bristol precedes optional moods',async () => {
  await scenario(async ({page,form}) => {
    const catalogLoads = () => page.evaluate(() => performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/wisdom-data.js')).length);
    assert.equal(await catalogLoads(),0);
    await page.locator('header [data-action="add"]').click();
    assert.ok(await form.evaluate(f=>f.querySelector('#bristol-field').offsetTop < f.querySelector('#before-options').offsetTop));
    await form.getByRole('checkbox').uncheck();
    assert.equal(await form.locator('#bristol-field').isVisible(),false);
    assert.equal(await catalogLoads(),1);
  });
});

test('breath phases use session time through freeze, navigation, interruption, restart and motion changes',async()=>{
  await scenario(async({page,button,nav})=>{
    await page.clock.install({time:new Date('2026-03-01T10:00:00Z')});
    await page.reload();
    await page.clock.pauseAt(new Date('2026-03-01T10:01:00Z'));
    await nav('Zen Corner').click();
    await page.locator('#length-box').selectOption('3');
    await page.locator('#zen-holds').check();
    await button('Start · Box Breathing').click();
    const orb = page.locator('.zen-orb');
    assert.equal(await page.locator('#zen-progress').getAttribute('max'),'180');
    await page.clock.fastForward(4250);
    await page.locator('.zen-orb[data-phase=full]').waitFor();
    await page.clock.fastForward(4000);
    await page.locator('.zen-orb[data-phase=out]').waitFor();
    await button('Pause').click();
    const position = () => orb.evaluate(node=>node.getAnimations()[0].currentTime);
    const frozen = await position();
    await page.clock.fastForward(9000);
    assert.equal(await position(),frozen);
    await button('Resume').click();
    await page.clock.fastForward(4000);
    await page.locator('.zen-orb[data-phase=empty]').waitFor();
    await nav('Journal').click();
    await page.locator('#page[data-route=journal]').waitFor();
    await page.clock.fastForward(5000);
    await nav('Zen Corner').click();
    await button('Resume').click();
    await page.locator('.zen-orb[data-phase=empty]').waitFor();
    await page.evaluate(()=>document.dispatchEvent(new Event('zen-interrupted')));
    await button('Resume').waitFor();
    await button('Restart').click();
    await page.locator('.zen-orb[data-phase=in]').waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.fastForward(300);
    await page.locator('.zen-orb[data-motion=false]').waitFor();
    assert.equal(await orb.evaluate(node=>node.getAnimations().length),0);
    await button('Stop').click();
    assert.ok(await button('Start · Box Breathing').evaluate(node=>node===document.activeElement));
  });
});

test('Spanish sensory alternatives allow paused navigation at enlarged text on a small screen',async()=>{
  await scenario(async({page})=>{
    await page.goto(base+'#zen');
    await page.locator('#language').selectOption('es');
    await page.evaluate(()=>document.documentElement.style.fontSize='24px');
    const fits = ()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    assert.ok(await fits());
    await page.locator('[data-exercise="ground"]').click();
    await page.locator('[data-action="zen-toggle"]').click();
    for (const word of ['formas','texturas','vibraciones','aromas','apoyo']) {
      await page.locator('.zen-cue').getByText(new RegExp(word)).waitFor();
      assert.ok(await fits());
      if (word!=='apoyo') await page.locator('[data-action="zen-next"]').click();
    }
    assert.ok(await page.locator('[data-action="zen-next"]').isDisabled());
  },{viewport:{width:320,height:600}});
});

test('muted session defers decoding until explicit unmute and respects paused track changes',async()=>{
  await scenario(async({page,nav,button})=>{
    const audio = [];
    page.on('request',req=>{ if (req.url().includes('/audio/')) audio.push(req.url().split('/').pop()); });
    await nav('Zen Corner').click();
    await button('Mute audio').click();
    await button('Start · Mindful Breathing').click();
    await button('Pause').click();
    await button('Mute audio').click();
    await page.locator('#active-meditation-track').selectOption('soft-wind');
    assert.deepEqual(audio,[]);
    await button('Resume').click();
    await page.locator('#zen-audio-status').getByText('Ambient audio playing').waitFor();
    assert.deepEqual(audio,['soft-wind.mp3']);
    await button('Stop').click();
    await page.locator('#zen-audio-status').getByText('Audio stopped').waitFor();
  });
});

async function observeSpeech(page) {
  await page.addInitScript(()=>{
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    const connect = AudioNode.prototype.connect;
    const nodes = new WeakMap();
    AudioNode.prototype.connect = function(target,...args) {
      if (this instanceof GainNode && target instanceof AudioDestinationNode) {
        window.buses ??= [];
        window.buses.push(this);
      }
      return connect.call(this,target,...args);
    };
    AudioBufferSourceNode.prototype.start = function(at,offset,duration) {
      if (!this.loop) {
        const record = {offset,duration};
        nodes.set(this,record);
        window.clips.push(record);
        this.addEventListener('ended',()=>record.ended=true);
      }
      return start.apply(this,arguments);
    };
    AudioBufferSourceNode.prototype.stop = function(){
      if (nodes.has(this)) nodes.get(this).stopped = true;
      return stop.apply(this,arguments);
    };
  });
  await page.reload();
}

test('speech is opt-in, ducks ambience and preserves the spoken offset across transport and navigation',async()=>{
  await scenario(async({page,nav,button})=>{
    await observeSpeech(page);
    const requests=[];
    page.on('request',req=>{ if (req.url().includes('/narration/')) requests.push(req.url()); });
    await nav('Zen Corner').click();
    const voice = page.locator('#zen-voice');
    assert.equal(await voice.inputValue(),'off');
    await voice.selectOption('female');
    await page.locator('#zen-voice-volume').focus();
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    await page.reload();
    assert.equal(await voice.inputValue(),'female');
    assert.equal(await page.locator('#zen-voice-volume').inputValue(),'99');
    await button('Choose meditation · Let That Shit Go').click();
    assert.deepEqual(requests,[]);
    await button('Begin meditation').click();
    await page.waitForFunction(()=>window.clips.length===1 && window.buses[0].gain.value<.11);
    assert.ok(requests[0].endsWith('/af_heart/let-go-0.mp3'));
    assert.equal(await page.locator('#active-meditation-volume').inputValue(),'25');
    assert.ok(await page.evaluate(()=>Math.abs(buses[2].gain.value-.99)<.002));
    await button('Pause').click();
    assert.ok(await page.evaluate(()=>clips[0].stopped));
    await page.waitForFunction(()=>Math.abs(buses[0].gain.value-.25)<.001);
    await button('Resume').click();
    await page.waitForFunction(()=>clips.length===2);
    assert.ok(await page.evaluate(()=>clips[1].offset>0));
    await button('Restart').click();
    await page.waitForFunction(()=>clips.length===3);
    assert.ok(await page.evaluate(()=>clips[1].stopped && clips[2].offset===0));
    await nav('Journal').click();
    assert.ok(await page.evaluate(()=>clips[2].stopped));
    await nav('Zen Corner').click();
    await button('Resume').click();
    await page.waitForFunction(()=>clips.length===4);
    await button('Stop').click();
    assert.ok(await page.evaluate(()=>clips.every(c=>c.stopped)));
  });
});

test('Spanish spoken phases follow holds, replace conflicting cues, and stop on voice opt-out',async()=>{
  await scenario(async({page})=>{
    await observeSpeech(page);
    await page.clock.install({time:new Date('2026-03-01T10:00:00Z')});
    await page.goto(base+'#zen');
    await page.reload();
    await page.clock.pauseAt(new Date('2026-03-01T10:01:00Z'));
    await page.locator('#language').selectOption('es');
    await page.locator('#zen-voice').selectOption('male');
    await page.locator('.zen-audio-settings summary').click();
    await page.locator('[data-audio=effects]').check();
    await page.locator('#zen-holds').check();
    const paths=[];
    page.on('request',req=>paths.push(new URL(req.url()).pathname));
    await page.locator('[data-exercise=box]').click();
    for (const [i,name] of ['in','hold','out','hold'].entries()) {
      if (i) await page.clock.fastForward(4000);
      await page.waitForFunction(n=>clips.length===n,i+1,{polling:50});
      assert.ok(paths.includes('/narration/em_alex/'+name+'.mp3'));
      assert.ok(await page.evaluate(()=>clips.slice(0,-1).every(c=>c.stopped||c.ended)));
    }
    assert.ok(!paths.some(path=>/\/(inhale|exhale|start)\.mp3$/.test(path)));
    await page.locator('#zen-voice').selectOption('off');
    assert.ok(await page.evaluate(()=>clips.at(-1).stopped));
    await page.locator('[data-action=zen-stop]').click();
  },{viewport:{width:360,height:720},reducedMotion:'reduce'});
});

test('corrupt and missing speech leave the clock usable and late decoding cannot restart a stopped session',async()=>{
  await scenario(async({page,nav,button})=>{
    await observeSpeech(page);
    await nav('Zen Corner').click();
    await page.locator('#zen-voice').selectOption('female');
    const url='**/narration/af_heart/in.mp3';
    for (const response of [{status:200,body:'invalid mp3'},{status:204}]) {
      await page.route(url,r=>r.fulfill(response));
      await button('Start · Relaxing Breathing').click();
      await page.locator('#voice-error').getByText(/Voice clip unavailable/).waitFor();
      await button('Pause').click();
      await button('Stop').click();
      await page.unroute(url);
    }
    let release;
    const pending = new Promise(resolve=>{ release=resolve; });
    await page.route(url,async r=>{ await pending; await r.continue(); });
    const requested=page.waitForRequest(url);
    await button('Start · Relaxing Breathing').click();
    await requested;
    await button('Stop').click();
    const loaded=page.waitForResponse(url);
    release();
    await loaded;
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(()=>clips),[]);
  });
});

test('offline local asset handler supplies voice-only playback and live language changes',async()=>{
  await scenario(async({page,context,nav})=>{
    await observeSpeech(page);
    await nav('Zen Corner').click();
    await page.locator('#zen-voice').selectOption('female');
    await page.locator('[data-exercise=let-go]').click();
    await page.locator('#zen-session-track').selectOption('silent');
    // Simulate Capacitor's local asset handler with the network disconnected.
    const paths=[];
    await page.route('**/narration/*/let-go-0.mp3',async route=>{
      const path = new URL(route.request().url()).pathname;
      paths.push(path);
      await route.fulfill({path:root+path,contentType:'audio/mpeg'});
    });
    await page.route(base+'mascot.svg',route=>route.fulfill({path:resolve(root,'mascot.svg')}));
    await page.route(base+'icon.svg',route=>route.fulfill({path:resolve(root,'icon.svg')}));
    await context.setOffline(true);
    await page.locator('[data-action=zen-begin]').click();
    await page.waitForFunction(()=>clips.length===1);
    await page.locator('#language').selectOption('es');
    await page.waitForFunction(()=>clips.length===2);
    await page.locator('#zen-voice').selectOption('male');
    await page.waitForFunction(()=>clips.length===3);
    await page.locator('#language').selectOption('en');
    await page.waitForFunction(()=>clips.length===4);
    assert.deepEqual(paths,['af_heart','ef_dora','em_alex','am_michael'].map(id=>'/narration/'+id+'/let-go-0.mp3'));
    assert.ok(await page.evaluate(()=>clips.slice(0,3).every(c=>c.stopped)));
    await page.locator('[data-action=zen-stop]').click();
    assert.ok(await page.evaluate(()=>clips[3].stopped));
  });
});

const hallKey='poopzen.hall.v1';
const readHall=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),hallKey);
test('Hall migrates once, keeps secrets out of markup, filters and persists across themes and languages',async()=>{
  await scenario(async({page})=>{
    await page.evaluate(({key,hallKey,meditationKey,sample})=>{
      localStorage.setItem(hallKey,'{broken');
      localStorage.setItem(key,JSON.stringify(sample.entries));
      localStorage.setItem(meditationKey,JSON.stringify(sample.meditations));
    },{key,hallKey,meditationKey,sample:completeBackup()});
    await page.reload();
    await page.locator('#hall-notice').getByText('From your history').waitFor();
    const old=await readHall(page);
    assert.equal(old.unlocked['journal:1'],null);
    assert.equal(old.unlocked['let-go'],null);
    await page.reload();
    assert.deepEqual(await readHall(page),old);
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    await page.locator('.hall-pocket').click();
    await page.waitForSelector('.trophy');
    assert.equal(await page.locator('.trophy').count(),100);
    assert.doesNotMatch(await page.locator('.hall').innerHTML(),/Banano|banano|Napoleon|developer/);
    await page.selectOption('[data-hall-filter=rarity]','4');
    assert.equal(await page.locator('.trophy').count(),5);
    await page.selectOption('[data-hall-filter=status]','1');
    assert.equal(await page.locator('.trophy').count(),0);
    await page.selectOption('[data-hall-filter=status]','0');
    await page.selectOption('#language','es');
    await page.locator('.trophy summary').first().press('Enter');
    await page.getByText('Logro secreto',{exact:true}).waitFor();
    await page.evaluate(()=>{localStorage.setItem('poopzen.theme.v1','dark')});
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.locator('#hall-notice').innerText(),'');
  },{viewport:{width:320,height:680},reducedMotion:'reduce'});
});

test('Hall defers notices until Wisdom closes, keeps discoveries and restores achievement JSON',async()=>{
  await scenario(async({page,form,nav,button})=>{
    await page.locator('header [data-action=add]').click();
    await form.getByRole('radio',{name:/The Zen Master/}).check();
    await form.locator('textarea').fill('Banano! Queso.');
    await button('Save entry').click();
    await page.waitForSelector('#wisdom-image:not([hidden])');
    const saved=await readHall(page);
    assert.ok(saved.unlocked.banano&&saved.unlocked.cheese);
    assert.equal(saved.quotes.length,1);
    assert.equal(saved.images.length,1);
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    await page.locator('#recap-dialog').getByRole('button',{name:'Continue',exact:true}).click();
    await page.waitForSelector('#hall-notice strong');
    await nav('Settings').click();
    await page.locator('[data-hall-pref=sound]').check();
    await page.locator('[data-hall-pref=alerts]').uncheck();
    await button('Export JSON').click();
    const data=JSON.parse(await page.locator('#export-text').inputValue());
    assert.equal(data.achievements.unlocked.banano,saved.unlocked.banano);
    assert.equal(data.achievements.alerts,false);
    assert.equal(data.achievements.sound,true);
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    await page.evaluate(k=>localStorage.removeItem(k),hallKey);
    for(const mode of ['replace','merge','merge']){
      await button('Import JSON backup').click();
      await page.fill('#backup-text',JSON.stringify(data));
      await page.selectOption('#import-mode',mode);
      await button('Import backup').click();
      if(mode==='replace') await page.locator('#confirm-submit').click();
      await page.waitForSelector('dialog[open]',{state:'detached'});
      const restored=await readHall(page);
      assert.equal(restored.unlocked.banano,saved.unlocked.banano);
      assert.deepEqual(restored.images,saved.images);
      assert.deepEqual(restored.quotes,saved.quotes);
      assert.equal(restored.journal,1);
    }
    await button('Delete all entries').click();
    await page.locator('#confirm-submit').click();
    await page.waitForSelector('dialog[open]',{state:'detached'});
    assert.equal((await readHall(page)).unlocked.banano,saved.unlocked.banano);
  });
});

test('Hall queues soundscape discoveries during practice and wake locks follow active sessions only',async()=>{
  await scenario(async({page,nav,button})=>{
    await page.addInitScript(()=>{
      window.held=0;
      Object.defineProperty(navigator,'wakeLock',{value:{request:async type=>{
        if(type!=='screen') throw Error(type);
        held++;
        return Object.assign(new EventTarget(),{release:async()=>held--});
      }}});
    });
    await page.reload();
    await nav('Zen Corner').click();
    assert.equal(await page.evaluate(()=>held),0);
    await page.locator('[data-exercise=box]').click();
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).sounds.length===1,hallKey);
    assert.equal(await page.evaluate(()=>held),1);
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    await button('Pause').click();
    assert.equal(await page.evaluate(()=>held),0);
    await button('Resume').click();
    assert.equal(await page.evaluate(()=>held),1);
    await button('Stop').click();
    assert.equal(await page.evaluate(()=>held),0);
    await page.waitForSelector('#hall-notice strong');
    await page.locator('[data-exercise=let-go]').click();
    await button('Begin meditation').click();
    assert.equal(await page.evaluate(()=>held),1);
    await nav('Journal').click();
    assert.equal(await page.evaluate(()=>held),0);
  });
});

test('Hall practices complete without wake lock support and release late grants after exit',async()=>{
  await scenario(async({page,nav,button})=>{
    await page.clock.install();
    await nav('Zen Corner').click();
    await page.evaluate(()=>Object.defineProperty(navigator,'wakeLock',{configurable:true,value:undefined}));
    await page.locator('[data-exercise=box]').click();
    await page.clock.fastForward(61000);
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).quick.includes('box'),hallKey);
    await page.evaluate(()=>Object.defineProperty(navigator,'wakeLock',{value:{request:()=>new Promise(resolve=>{
      window.grant=()=>resolve({release:async()=>window.released=true});
    })}}));
    await page.locator('[data-exercise=box]').click();
    await button('Stop').click();
    await page.evaluate(()=>grant());
    assert.equal(await page.evaluate(()=>released),true);
  });
});

test('Hall sound needs opt-in and enabled effects, with no tracking loss when alerts are off',async()=>{
  await scenario(async({page,nav})=>{
    await observeSpeech(page);
    await nav('Settings').click();
    await page.locator('[data-hall-pref=sound]').check();
    await page.evaluate(()=>localStorage.setItem('poopzen.audio.v1',JSON.stringify({effects:true,saveEffect:true})));
    await page.reload();
    await nav('Hall of Shit').click();
    await page.waitForFunction(()=>clips.length===1);
    await nav('Settings').click();
    await page.locator('[data-hall-pref=alerts]').uncheck();
    await nav('Insights').click();
    await page.waitForSelector('#page[data-route=insights]');
    assert.ok((await readHall(page)).unlocked.insights);
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    assert.equal(await page.evaluate(()=>clips.length),1);
  });
});

async function openRevelation(page){
  await page.click('header [data-action=add]');
  await page.check('#entry-form input[name=type][value="0"]');
  await page.click('#entry-form [type=submit]');
  await page.waitForSelector('#recap-dialog[open]');
}
test('Revelation is already saved on modal open, silent by default and dismissible in each phase',async()=>{
  await scenario(async({page})=>{
    const clips=[];
    page.on('request',req=>{if(req.url().includes('/revelation/')) clips.push(req.url());});
    await page.evaluate(k=>{
      window.saved=[];
      const show=HTMLDialogElement.prototype.showModal;
      HTMLDialogElement.prototype.showModal=function(){
        if(this.id==='recap-dialog') saved.push(JSON.parse(localStorage.getItem(k)).length);
        return show.call(this);
      };
    },key);
    for(const [i,ms] of [0,320,680,910].entries()){
      await openRevelation(page);
      assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'close');
      await page.evaluate(ms=>{
        const anim=document.getElementById('recap-dialog').getAnimations({subtree:true});
        if(!anim.length) throw Error('Missing reveal');
        for(const a of anim){a.pause();a.currentTime=ms;}
      },ms);
      if(i%2) await page.keyboard.press('Escape');
      else await page.locator('#recap-dialog [data-action=close]').click();
      await page.waitForSelector('#recap-dialog[open]',{state:'detached'});
      if(i===2) await page.click('#gut-dialog [data-action=close]');
    }
    assert.deepEqual(await page.evaluate(()=>saved),[1,2,3,4]);
    assert.deepEqual(clips,[]);
  });
});

test('Revelation respects reduced motion, carries accurate credits and shows Hall discovery totals',async()=>{
  await scenario(async({page})=>{
    await page.evaluate(()=>localStorage.setItem('poopzen.wisdom-decks.v1',JSON.stringify({images:{queue:['91281949']},quotes:{queue:['q-025']}})));
    await openRevelation(page);
    await page.waitForSelector('#wisdom-image:not([hidden])');
    const card=page.locator('#recap-dialog');
    assert.equal(await card.evaluate(node=>node.getAnimations({subtree:true}).length),0);
    assert.match(await card.locator('#finds').innerText(),/1\/200.*1\/500/);
    assert.match(await card.locator('#wisdom-author').innerText(),/Darwin/);
    assert.match(await card.locator('#art-byline').innerText(),/Felic/);
    assert.ok(await card.locator('#wisdom-license').isVisible());
    await page.click('#art-credit');
    assert.ok(await card.locator('#wisdom-image-credit').isVisible());
    assert.match(await card.locator('#wisdom-changes').innerText(),/WebP/);
    assert.ok((await readHall(page)).unlocked.credits);
    await page.evaluate(()=>document.documentElement.style.fontSize='24px');
    assert.ok(await card.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector('[data-action=close]').getBoundingClientRect().bottom<=innerHeight));
    await page.keyboard.press('Escape');
  },{reducedMotion:'reduce',viewport:{width:320,height:568}});
});

test('Revelation audio opt-in survives reload, leaves the Hall waiting and cancels on dismissal',async()=>{
  await scenario(async({page,nav})=>{
    await observeSpeech(page);
    await nav('Zen Corner').click();
    await page.locator('.zen-audio-settings summary').click();
    await page.locator('[data-audio=effects]').check();
    await nav('Settings').click();
    await page.locator('[data-audio=rewardTone]').check();
    await page.locator('[data-hall-pref=sound]').check();
    await page.reload();
    assert.ok(await page.locator('[data-audio=rewardTone]').isChecked());
    assert.equal(await page.locator('[data-audio=rewardTouch]').count(),0);
    const files=[];
    page.on('request',req=>{if(req.url().endsWith('.mp3')) files.push(req.url());});
    assert.equal(await page.evaluate(()=>clips.length),0);
    await openRevelation(page);
    await page.waitForFunction(()=>clips.length===1);
    assert.equal(files.length,1);
    assert.ok(files[0].includes('/revelation/'));
    assert.equal(await page.locator('#hall-notice').innerText(),'');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>clips[0].stopped);
    await page.waitForSelector('#hall-notice strong');
    await page.waitForFunction(()=>clips.length===2);
    assert.ok(files[1].endsWith('/save.mp3'));
    await openRevelation(page);
    await page.waitForFunction(()=>clips.length===3);
    await page.evaluate(()=>location.hash='journal');
    await page.waitForFunction(()=>clips[2].stopped&&!document.querySelector('#recap-dialog').open);
  });
});

test('Revelation ignores corrupted and late cues and sends one opt-in Android touch per save',async()=>{
  await scenario(async({page})=>{
    await observeSpeech(page);
    await page.addInitScript(()=>{
      window.ticks=0;
      window.Capacitor={getPlatform:()=>'android',nativePromise:async(name,method)=>{
        if(name==='RewardTouch'&&method==='tick') ticks++;
        return {};
      }};
    });
    await page.evaluate(()=>localStorage.setItem('poopzen.audio.v1',JSON.stringify({effects:true,rewardTone:true})));
    await page.goto(base+'#settings');
    await page.reload();
    let release;
    const pending=new Promise(resolve=>release=resolve);
    let count=0;
    await page.route('**/revelation/*.mp3',async route=>{
      if(++count===1) await route.fulfill({body:'broken',contentType:'audio/mpeg'});
      else {await pending;await route.continue();}
    });
    await openRevelation(page);
    await page.waitForSelector('#wisdom-image:not([hidden])');
    assert.equal(await page.evaluate(()=>ticks),0);
    await page.keyboard.press('Escape');
    await page.check('[data-audio=rewardTouch]');
    await page.reload();
    assert.ok(await page.isChecked('[data-audio=rewardTouch]'));
    const req=page.waitForRequest('**/revelation/*.mp3');
    await openRevelation(page);
    await req;
    assert.equal(await page.evaluate(()=>ticks),1);
    await page.keyboard.press('Escape');
    const response=page.waitForResponse('**/revelation/*.mp3');
    release();
    await response;
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>clips.length),0);
    assert.equal(count,2);
  });
});

test('Revelation long bilingual artwork and quote exports stay within the Android PNG bounds',async()=>{
  for(const lang of ['en','es']) await scenario(async({page})=>{
    await page.addInitScript(lang=>{
      localStorage.setItem('poopzen.language.v1',lang);
      localStorage.setItem('poopzen.wisdom-decks.v1',JSON.stringify({images:{queue:['81795894']},quotes:{queue:['q-025']}}));
      const paint=CanvasRenderingContext2D.prototype.fillText;
      window.ink=[];
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
        ink.push({text,x,y,width:this.measureText(text).width,height:this.canvas.height});
        return paint.call(this,text,x,y,...rest);
      };
      Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});
    },lang);
    await page.reload();
    await openRevelation(page);
    await page.waitForSelector('#wisdom-image:not([hidden])');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#wisdom-share')]);
    const png=await readFile(await download.path());
    assert.equal(png.readUInt32BE(16),1080);
    assert.ok(png.length<6000000&&png.readUInt32BE(20)<=2400);
    const lines=await page.evaluate(()=>ink);
    assert.ok(lines.length>10);
    for(const {text,x,y,width,height} of lines){
      assert.ok(x-width/2>=40&&x+width/2<=1040&&y<height-40,text);
    }
    const letters=lines.map(r=>r.text).join('').replaceAll(' ','');
    const image=require('../wisdom/images.json').find(i=>i.id==='81795894');
    for(const value of [image.author,image.source,image.title,'Charles Darwin',require('../wisdom/quotes.json')[24][lang]]){
      assert.ok(letters.includes(value.replaceAll(' ','')),value);
    }
    assert.ok(!letters.includes('/500'));
  });
});
