import defaultDb from '../assets/database.json';

export interface DosageItem {
  species: string;
  route: string;
  rate: string;
}

export interface WithdrawalInfo {
  meat: string;
  milk: string;
}

export interface Drug {
  id: number;
  name: string;
  generic: string;
  class: string;
  species: string[];
  composition?: string;
  manufacturer?: string;
  dosage?: DosageItem[];
  withdrawal?: WithdrawalInfo;
  indications?: string[];
  contraindications?: string;
  sideEffects?: string;
}

const LOCAL_DB_KEY = 'vetsdrugs_local_db';

// Fallback in-memory database if localStorage is unavailable
let inMemoryDrugs: Drug[] = [];

/**
 * Retrieve all drugs from local storage or bundled assets.
 */
function loadLocalDrugs(): Drug[] {
  try {
    const stored = localStorage.getItem(LOCAL_DB_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to load database from localStorage, using memory/assets', e);
  }

  // Fallback to bundled asset
  const defaultDrugs = (defaultDb.drugs || []) as Drug[];
  saveLocalDrugs(defaultDrugs);
  return defaultDrugs;
}

/**
 * Save drugs back to storage.
 */
function saveLocalDrugs(drugs: Drug[]): boolean {
  inMemoryDrugs = drugs;
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(drugs));
    return true;
  } catch (e) {
    console.error('Failed to write database to localStorage', e);
    return false;
  }
}

// Initialize memory cache
inMemoryDrugs = loadLocalDrugs();

/**
 * Get all drugs.
 */
export function getDrugs(): Promise<Drug[]> {
  return Promise.resolve([...inMemoryDrugs]);
}

/**
 * Search drugs by name, generic, class, manufacturer, or species.
 */
export function searchDrugs(q: string): Promise<Drug[]> {
  const queryStr = (q || '').trim().toLowerCase();
  if (!queryStr) {
    return Promise.resolve([...inMemoryDrugs]);
  }

  const matches = inMemoryDrugs.filter((drug) => {
    const nameMatch = drug.name?.toLowerCase().includes(queryStr);
    const genericMatch = drug.generic?.toLowerCase().includes(queryStr);
    const classMatch = drug.class?.toLowerCase().includes(queryStr);
    const manufacturerMatch = drug.manufacturer?.toLowerCase().includes(queryStr);
    const speciesMatch = drug.species?.some((sp) => sp.toLowerCase().includes(queryStr));
    return nameMatch || genericMatch || classMatch || manufacturerMatch || speciesMatch;
  });

  return Promise.resolve(matches);
}

/**
 * Get a drug by its unique ID.
 */
export function getDrugById(id: number): Promise<Drug | null> {
  const drug = inMemoryDrugs.find((d) => d.id === id);
  return Promise.resolve(drug ? { ...drug } : null);
}

/**
 * Create a new drug record.
 */
export function createDrug(drugData: Omit<Drug, 'id'>): Promise<Drug> {
  const maxId = inMemoryDrugs.reduce((max, d) => (d.id > max ? d.id : max), 0);
  const newDrug: Drug = {
    ...drugData,
    id: maxId + 1,
  };

  const updatedList = [...inMemoryDrugs, newDrug];
  saveLocalDrugs(updatedList);
  return Promise.resolve(newDrug);
}

/**
 * Update an existing drug record.
 */
export function updateDrug(id: number, drugData: Partial<Drug>): Promise<Drug | null> {
  const index = inMemoryDrugs.findIndex((d) => d.id === id);
  if (index === -1) {
    return Promise.resolve(null);
  }

  const updatedDrug = {
    ...inMemoryDrugs[index],
    ...drugData,
    id, // Keep the same ID
  };

  const updatedList = [...inMemoryDrugs];
  updatedList[index] = updatedDrug;
  saveLocalDrugs(updatedList);

  return Promise.resolve(updatedDrug);
}

/**
 * Delete a drug record by ID.
 */
export function deleteDrug(id: number): Promise<Drug | null> {
  const index = inMemoryDrugs.findIndex((d) => d.id === id);
  if (index === -1) {
    return Promise.resolve(null);
  }

  const deletedDrug = inMemoryDrugs[index];
  const updatedList = inMemoryDrugs.filter((d) => d.id !== id);
  saveLocalDrugs(updatedList);

  return Promise.resolve(deletedDrug);
}

/**
 * Reset the database to the default seed data.
 */
export function resetDatabase(): Promise<void> {
  const defaultDrugs = (defaultDb.drugs || []) as Drug[];
  saveLocalDrugs(defaultDrugs);
  return Promise.resolve();
}
