// Les quatre routes des nouveaux experts (sim/brains/planner.js), une par victoire.
import { master } from './master.js';
import { respect } from './respect.js';
import { fame } from './legend.js';
import { ghost } from './ghost.js';

export const ROADS = { domination: master, reputation: respect, legend: fame, shadow: ghost };
