// A tiny graph-based dialogue runner. Nodes may advance automatically,
// offer choices, or both. Effects are applied when a node is entered.
export class DialogueRunner {
  constructor(game, dialogue, options = {}) {
    this.game = game;
    this.dialogue = dialogue;
    this.nodes = dialogue.nodes;
    this.start = dialogue.start || Object.keys(dialogue.nodes)[0];
    this.nodeId = this.start;
    this.finished = false;
    this.onEnd = options.onEnd || null;
    this.onChoice = options.onChoice || null;
    this._entered = new Set();
  }

  get node() {
    return this.nodes[this.nodeId] || { speaker: '', text: '', next: 'end' };
  }

  get hasChoices() {
    const node = this.node;
    return Array.isArray(node.choices) && node.choices.length > 0;
  }

  get choices() {
    return this.hasChoices ? this.node.choices.filter((c) => !c.condition || c.condition(this.game)) : [];
  }

  enter() {
    if (this.finished) return this.node;
    const node = this.node;
    if (node.effect && !this._entered.has(this.nodeId)) {
      this._entered.add(this.nodeId);
      node.effect(this.game);
    }
    return node;
  }

  advance() {
    if (this.finished) return this.node;
    const node = this.node;
    if (node.next && node.next !== this.nodeId) {
      this.nodeId = node.next;
      if (this.nodeId === 'end') {
        this.finished = true;
        if (this.onEnd) this.onEnd();
        return this.node;
      }
    }
    return this.enter();
  }

  choose(index) {
    if (this.finished || !this.hasChoices) return false;
    const choice = this.choices[index];
    if (!choice) return false;
    if (choice.effect) choice.effect(this.game);
    if (this.onChoice) this.onChoice(choice, index);
    if (choice.next === 'end') {
      this.nodeId = 'end';
      this.finished = true;
      if (this.onEnd) this.onEnd();
      return true;
    }
    this.nodeId = choice.next;
    this.enter();
    return true;
  }

  restart() {
    this.nodeId = this.start;
    this.finished = false;
    this._entered = new Set();
  }
}

// Development helper: checks that every jump target exists.
export function validateDialogue(dialogue) {
  const errors = [];
  for (const [id, node] of Object.entries(dialogue.nodes || {})) {
    if (node.next && node.next !== 'end' && !dialogue.nodes[node.next]) {
      errors.push(`${dialogue.id}:${id} -> missing ${node.next}`);
    }
    for (const c of node.choices || []) {
      if (c.next && c.next !== 'end' && !dialogue.nodes[c.next]) {
        errors.push(`${dialogue.id}:${id} choice -> missing ${c.next}`);
      }
    }
  }
  return errors;
}
