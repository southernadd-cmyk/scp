// The Unity view: loads the WebGL build that GitHub makes from unity/ (see .github/workflows/unity.yml)
// and sends it the same features the words describe. Until it's ready, or if it can't run (no build
// yet, no WebGL 2, a load error), the 2D picture is used instead. Unity takes no input: its canvas is
// hidden from screen readers, can't be focused or clicked, and Unity never captures the keyboard.
(function (root) {
  'use strict';

  const BASE = 'view3d/';

  function webgl2() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
  }

  // Which file is which, from the list the build writes (the names depend on Unity's compression).
  function pickFiles(names) {
    const find = test => names.find(test);
    const f = {
      loader: find(n => n.endsWith('.loader.js')),
      data: find(n => /\.data(\.|$)/.test(n)),
      framework: find(n => /\.framework\.js(\.|$)/.test(n)),
      code: find(n => /\.wasm(\.|$)/.test(n)),
    };
    return f.loader && f.data && f.framework && f.code ? f : null;
  }

  function create(canvas, hooks = {}) {
    let state = 'idle', instance = null, latest = null;

    function send(view) {
      try { instance.SendMessage('Bridge', 'SetView', JSON.stringify(view)); }
      catch (e) { fail(e); }
    }
    function fail(e) {
      if (state === 'failed') return;
      state = 'failed';
      if (e) console.warn('Unity view not used:', e.message || e);
      if (hooks.onFail) hooks.onFail();
    }

    canvas.addEventListener('webglcontextlost', () => fail(new Error('Unity lost its graphics context')));

    // The bridge may signal during startup, before the loader promise resolves.
    let signalled = false;
    function tryReady() {
      if (!instance || !signalled || state !== 'loading') return;
      state = 'ready';
      if (latest) send(latest);
      if (state === 'ready' && hooks.onReady) hooks.onReady();
    }

    // Called by unity/Assets/Plugins/WebGL/bridge.jslib.
    root.UnrememberedUnity = {
      ready() { signalled = true; tryReady(); },
      error(message) { fail(new Error(message)); },
    };

    async function load(pixelRatio) {
      if (state !== 'idle') return;
      if (!webgl2()) { fail(new Error('WebGL 2 is not available')); return; }
      state = 'loading';
      try {
        const list = await fetch(BASE + 'files.json', { cache: 'no-cache' });
        if (!list.ok) throw new Error('no Unity build yet');
        const names = await list.json();
        if (!names.length) throw new Error('no Unity build yet');
        const files = pickFiles(names);
        if (!files) throw new Error('the Unity build is incomplete');
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          // The query changes about every half hour, so a new loader is picked up soon after a build.
          s.src = BASE + files.loader + '?' + Date.now().toString(36).slice(0, -4); s.onload = resolve; s.onerror = () => reject(new Error('the loader did not load'));
          document.head.appendChild(s);
        });
        if (typeof root.createUnityInstance !== 'function') throw new Error('the loader is not Unity\'s');
        instance = await root.createUnityInstance(canvas, {
          dataUrl: BASE + files.data,
          frameworkUrl: BASE + files.framework,
          codeUrl: BASE + files.code,
          companyName: 'Unremembered',
          productName: 'SCP: Unremembered',
          productVersion: '0.1',
          devicePixelRatio: pixelRatio,
          matchWebGLToCanvasSize: true,
          // Unity keeps its own copy of the build. Ask the server each time whether it has changed, so a
          // new build shows straight away; an unchanged one is a quick 'not modified'.
          // A pinned offline launch must not mix this snapshot with Unity's
          // separate version-unaware IndexedDB/CacheStorage contents.
          cacheControl: () => new URLSearchParams(location.search).get('hubOffline') === '1' ? 'no-store' : 'no-cache',
          showBanner: (msg, type) => { if (type === 'error') fail(new Error(msg)); },
        });
        tryReady();
      } catch (e) { fail(e); }
    }

    return {
      load,
      show(view) { latest = view; if (state === 'ready') send(view); },
      setPixelRatio(r) { if (instance && instance.Module) instance.Module.devicePixelRatio = r; },
      get ready() { return state === 'ready'; },
      get failed() { return state === 'failed'; },
    };
  }

  const api = { create, pickFiles };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.View3D = api;
})(typeof self !== 'undefined' ? self : this);
