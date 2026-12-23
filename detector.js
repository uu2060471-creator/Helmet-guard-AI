// AI MODULE: in Semester 2 you only need to change this file.
const HelmetDetector = {
  model: null,               // your trained model goes here
  minScore: 0.5,             // ignore weak detections

  async loadModel() {
    // TODO (Semester 2): load your model, e.g.
    // this.model = await tf.loadGraphModel('model/model.json');
  },

  // Return a list like:
  // [{ label: 'helmet' or 'no_helmet', score: 0.92, box: [x, y, width, height] }]
  async runModel(canvas) {
    // TODO (Semester 2): prepare the image, run this.model, convert its output
    return [];
  },

  async detect(canvas) {
    if (!this.model) return { status: 'unavailable' };   // never fake a result
    const found = (await this.runModel(canvas)).filter(d => d.score >= this.minScore);
    if (!found.length) return { status: 'none' };
    const bare = found.filter(d => d.label === 'no_helmet');
    const group = bare.length ? bare : found;            // any bare head counts
    return {
      status: bare.length ? 'no_helmet' : 'helmet',
      score: Math.max(...group.map(d => d.score)),
      boxes: found
    };
  }
};
