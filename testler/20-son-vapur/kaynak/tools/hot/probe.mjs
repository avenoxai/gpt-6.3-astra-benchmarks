// Serialized into a fresh local ?qa tab. Read-only with respect to scene,
// materials, geometry, state and rendering parameters. Restore all counting
// wrappers before taking any performance samples.
export function collect({source, views, reps, screenshots}) {
  const api = window.sv
  const {renderer: r, camera, scene, ferry, tea} = api.world
  const gl = r.getContext()
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const device = {
    renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    timer: !!timer, userAgent: navigator.userAgent,
    asset: document.querySelector('script[type=module]').src,
    size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    samples: gl.getParameter(gl.SAMPLES)
  }
  const sample = new Uint8Array(4)
  function sync() {
    // Force completion of the render chain. Includes CPU overhead, resolve
    // and the driver readback. This is NOT GPU elapsed time or game FPS.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
  }
  const round = x => Math.round(x * 1e3) / 1e3
  const stats = () => {
    const {calls, triangles, points, lines} = r.info.render
    return {calls, triangles, points, lines}
  }
  function identify(obj, geom, material, pass) {
    const names = []
    let tag
    for (let x = obj; x && !x.isScene; x = x.parent) {
      if (x.name) names.push(x.name)
      if (!tag && x === tea.tray) tag = 'tea'
      if (!tag && x === ferry.root) tag = 'ferry'
      if (!tag && x.name.startsWith('İki Balık • iskeleler')) tag = 'port'
      if (!tag && x.name.startsWith('Yedi Tepe')) tag = 'city'
      if (!tag && x.name.startsWith('Sis geçidi')) tag = 'rocks'
    }
    const uniforms = obj.material.uniforms || {}
    const actual = obj.material
    const has = k => Object.hasOwn(uniforms, k)
    const shader = actual.fragmentShader || ''
    if (!tag) {
      if (pass === 'post') tag = 'post'
      else if (pass === 'whaleMask' || /Yankı|İki Işık|İlk nefes|Açılan bulut|Kuyruk pırıltısı/.test(obj.name)) tag = 'whales'
      else if (has('rift') && has('rift2')) tag = geom.attributes.position.count > 4 ? 'cloudSurface' : 'cloudVolume'
      else if (shader.includes('length(w-cameraPosition)') || geom.attributes.weight) tag = 'below'
      else if (has('foam')) tag = 'wake'
      else if (obj.renderOrder === -999) tag = 'sky'
      else if (obj.isInstancedMesh && obj.instanceMatrix.count === 80 && !obj.name) tag = 'lanterns'
      else if (obj.name.startsWith('Karayel')) tag = 'gulls'
      else tag = 'other'
    }
    const sphere = geom.boundingSphere
    const d = sphere && !obj.isInstancedMesh
      ? round(sphere.center.clone().applyMatrix4(obj.matrixWorld).distanceTo(camera.position)) : null
    return {
      tag, path: names.reverse(), mesh: obj.name || actual.name || geom.type,
      material: actual.type, oid: obj.id, gid: geom.id, mid: material.id,
      positions: geom.attributes.position?.count, sourceIndices: geom.index?.count,
      instances: obj.isInstancedMesh ? obj.count : 1, renderOrder: obj.renderOrder,
      ...(sphere && d !== null ? {distance: d, radius: round(sphere.radius)} : {}),
      ...(geom.userData?.farCount ? {farTris: geom.userData.farCount/3, mediumTris: geom.userData.middleCount/3} : {})
    }
  }
  function tally(draw) {
    const direct = r.renderBufferDirect, render = r.render
    const rows = [], passes = [], raw = {calls: 0, triangles: 0, points: 0, lines: 0}
    const undo = []
    for (const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']) {
      const fn = gl[name]
      const own = Object.hasOwn(gl, name)
      gl[name] = function(...args) {
        const result = fn.apply(this, args)
        const mode = args[0]
        const n = args[name === 'drawRangeElements' ? 3 : name.startsWith('drawArrays') ? 2 : 1]
        const inst = name.endsWith('Instanced') ? args.at(-1) : 1
        raw.calls++
        if (mode === gl.TRIANGLES) raw.triangles += n * inst / 3
        if (mode === gl.POINTS) raw.points += n * inst
        if (mode === gl.LINES) raw.lines += n * inst / 2
        return result
      }
      undo.push(() => { if (own) gl[name] = fn; else delete gl[name] })
    }
    let pass, passCam, label
    r.render = function(s, eye) {
      const target = r.getRenderTarget()
      const prev = [pass, passCam, label]
      const size = target ? [target.width, target.height] : device.size
      label = s !== scene ? eye.isOrthographicCamera && size[0] === 512 && size[1] === 512 ? 'whaleMask' : 'post'
        : eye !== camera ? eye.fov === 102 ? 'porthole' : 'teaMirror'
        : size[0] !== device.size[0] ? 'teaBackdrop' : 'beauty'
      passCam = eye
      pass = passes.length
      const before = stats()
      const item = {pass, name: label, size, samples: target?.samples ?? device.samples}
      passes.push(item)
      try { return render.apply(this, arguments) }
      finally {
        const after = stats()
        for (const key of Object.keys(before)) item[key] = after[key] - before[key]
        ;[pass, passCam, label] = prev
      }
    }
    r.renderBufferDirect = function(eye, s, geom, material, obj) {
      const before = stats()
      const result = direct.apply(this, arguments)
      const after = stats()
      if (before.calls !== after.calls) {
        const stage = eye !== passCam ? 'shadowMap' : label
        const row = {pass, stage, ...identify(obj, geom, material, stage)}
        for (const key of Object.keys(before)) row[key] = after[key] - before[key]
        rows.push(row)
      }
      return result
    }
    try {
      const {stats: exported, p: pose} = draw()
      return {pose, exported, raw, rows, passes}
    } finally {
      r.render = render
      r.renderBufferDirect = direct
      for (const restore of undo) restore()
    }
  }
  const pending = []
  function time(draw) {
    const samples = []
    for (let i = 0; i < reps; i++) {
      const query = timer && gl.createQuery()
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
      const start = performance.now()
      draw()
      const cpu = performance.now() - start
      if (query) gl.endQuery(timer.TIME_ELAPSED_EXT)
      sync()
      const now = performance.now()
      const s = {cpu: round(cpu), complete: round(now - start)}
      samples.push(s)
      if (query) pending.push({query, s})
    }
    return samples
  }
  const out = []
  const begin = performance.now()
  for (const view of views) {
    api.reset()
    if (view.n) api.advance(source.keys.slice(0, view.n))
    const draw = view.intro ? () => api.intro(view.intro) : () => api.draw(view.mode)
    const warm = performance.now()
    for (let i=0;i<3;i++) draw()
    sync()
    const cold = round(performance.now() - warm)
    const {x,s,n,cam,mother,route} = api.get()
    const count = tally(draw)
    sync()
    const samples = time(draw)
    const frame = screenshots ? r.domElement.toDataURL('image/png').split(',')[1] : null
    out.push({view, state: {x,s,n,cam,mother,route}, cold, ...count, samples, frame})
  }
  const end = performance.now()
  return (async () => {
    let disjoint = false
    for (let retry = 0; retry < 12 && pending.length; retry++) {
      await new Promise(resolve => setTimeout(resolve, 5))
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) disjoint = true
      for (let i = pending.length-1; i >= 0; i--) {
        const {query, s} = pending[i]
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) continue
        if (!disjoint) s.gpu = round(gl.getQueryParameter(query, gl.QUERY_RESULT)/1e6)
        gl.deleteQuery(query)
        pending.splice(i, 1)
      }
    }
    for (const {query} of pending) gl.deleteQuery(query)
    return {out, device, disjoint, waiting: pending.length, ms: round(end - begin), glError: gl.getError()}
  })()
}
