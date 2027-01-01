import { choose } from './computer.js?v=0.6.2';
self.onmessage = ({ data }) => self.postMessage(choose(data.state, data.level));
