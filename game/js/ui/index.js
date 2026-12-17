import { createPanels } from './panels.js';
import { createHud } from './hud.js';

export function createUI(game) {
  const panels = createPanels(game);
  const hud = createHud(game);
  return {
    ...panels,
    hud,
    setOverlay: panels.setOverlay,
    toast: hud.toast,
  };
}
