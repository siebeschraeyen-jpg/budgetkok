// Draait de planner op de achtergrond, zodat de app niet hapert.
import { maakPlan } from './planner.js';
self.onmessage = ({ data }) => self.postMessage(maakPlan(data));
