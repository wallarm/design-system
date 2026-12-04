import { e2eScenarios } from '../e2eScenarios.js';

/** What a component promises: the titles of its folder's e2e tests of behavior, each once. */
export const parseGuarantees = (folder: string): string[] => [...new Set(e2eScenarios(folder))];
