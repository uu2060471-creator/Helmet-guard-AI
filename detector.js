// AI MODULE: ready-made OWL-ViT model running in the phone's browser.
const HelmetDetector = {
  model: null,
  loading: null,
  minScore: 0.12,   // raise if you get false detections, lower if it misses helmets

  say(text) { document.getElementById('message').textContent = text; },

  loadModel() {
    if (!this.loading) this.loading = (async () => {
      this.say('Loading AI model. The first time is a large download (about 155 MB), so use Wi-Fi.');
      const { pipeline, env } = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
      env.allowLocalModels = false;
      this.model = await pipeline('zero-shot-object-detection', 'Xenova/owlvit-base-patch32');
      this.say('AI model ready.');
    })().catch(e => {
      this.loading = null;   // allow another try
      this.say('AI model could not load. Check your internet and tap Check Helmet again.');
      throw e;
    });
    return this.loading;
  },

  async detect(canvas) {
    await this.loadModel();
    this.say('Checking the photo. This can take a while on a phone...');
    const found = (await this.model(canvas.toDataURL('image/jpeg'), ['helmet', 'human face'],
      { threshold: this.minScore }));
    this.say('Check finished.');

    const helmets = found.filter(d => d.label === 'helmet');
    const faces = found.filter(d => d.label === 'human face');
    // A face is covered if a helmet box sits over its forehead
    const covered = f => helmets.some(h => {
      const x = (f.box.xmin + f.box.xmax) / 2;
      const y = f.box.ymin + (f.box.ymax - f.box.ymin) * 0.15;
      return x > h.box.xmin && x < h.box.xmax && y > h.box.ymin && y < h.box.ymax;
    });
    const bare = faces.filter(f => !covered(f));

    if (!helmets.length && !faces.length) return { status: 'none' };
    const group = bare.length ? bare : helmets;
    return {
      status: bare.length ? 'no_helmet' : 'helmet',
      score: Math.max(...group.map(d => d.score))
    };
  }
};
