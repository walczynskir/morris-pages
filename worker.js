import { choose } from './computer.js?v=0.7.1';
self.onmessage = ({ data }) => self.postMessage(choose(data.state, data.level));
