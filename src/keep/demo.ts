// Made-up data for `npm run dev` + /keep?demo, so the Keep can be worked on without signing in.
import type { DriveFile, Register } from './types';

const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

export const demoRegister: Register = {
  exportedAt: new Date().toISOString(),
  projects: [
    { project: 'The Garden Gate', focus: 'Active', stage: 'Build', category: 'Build', nextAction: 'Hang the gate and fit the latch', vision: 'Ledged and braced oak gate for the side passage', costLow: 180, costHigh: 320, timeToFirstVersion: '3 weekends', commercialPotential: 'None', lastUpdated: ago(2), conceptPack: { label: 'Concept – The Garden Gate', url: 'https://example.com' }, folder: 'The Garden Gate' },
    { project: 'The Tin Whistle Book', focus: 'Active', stage: 'Concept', category: 'Creative', nextAction: 'Pick the first ten tunes', vision: 'Pocket book of session tunes with ornamentation marked', costLow: 60, costHigh: 200, timeToFirstVersion: '2 months', commercialPotential: 'Side income', lastUpdated: ago(9), conceptPack: null, folder: 'The Tin Whistle Book' },
    { project: 'The Weather Station', focus: 'Next up', stage: 'Plan', category: 'Digital', nextAction: 'Order the sensor board', vision: 'Solar-powered station logging wind and rain to a dashboard', costLow: 90, costHigh: 150, timeToFirstVersion: '4 weeks', commercialPotential: 'None', lastUpdated: ago(21), conceptPack: null, folder: 'The Weather Station' },
    { project: 'The Bike Shed', focus: 'Backlog', stage: 'Idea', category: 'Build', nextAction: 'Concept pack', vision: 'Lean-to shed for three bikes', costLow: null, costHigh: null, timeToFirstVersion: null, commercialPotential: 'Not assessed', lastUpdated: ago(48), conceptPack: null, folder: 'The Bike Shed' },
    { project: 'The Recipe Box', focus: 'Backlog', stage: 'Idea', category: 'Creative', nextAction: 'Concept pack', vision: 'Card index of family recipes', costLow: null, costHigh: null, timeToFirstVersion: null, commercialPotential: 'Not assessed', lastUpdated: ago(12), conceptPack: null, folder: 'The Recipe Box' },
    { project: 'The Honesty Stall', focus: 'Inbox', stage: 'Idea', category: 'Business', nextAction: 'Triage at the Sunday check-in', vision: 'Roadside stall selling surplus veg', costLow: null, costHigh: null, timeToFirstVersion: null, commercialPotential: 'Not assessed', lastUpdated: ago(1), conceptPack: null, folder: 'The Honesty Stall' },
    { project: 'The Bird Box', focus: 'Closed', stage: 'Done', category: 'Build', nextAction: 'None', vision: 'Cedar nest box with a camera', costLow: 30, costHigh: 45, timeToFirstVersion: '1 day', commercialPotential: 'None', lastUpdated: ago(70), conceptPack: null, folder: 'The Bird Box' },
  ],
};

export const demoFiles: DriveFile[] = [
  { id: 'd1', name: 'Concept - The Garden Gate v1.pdf', mimeType: 'application/pdf', group: 'Project folder', webViewLink: 'https://example.com', modifiedTime: ago(5) },
  { id: 'd2', name: 'The Garden Gate - concept sketch.svg', mimeType: 'image/svg+xml', group: 'Visuals', webViewLink: 'https://example.com', modifiedTime: ago(5) },
  { id: 'd3', name: 'The Garden Gate - 3D model.html', mimeType: 'text/html', group: 'Visuals', modifiedTime: ago(5) },
];
