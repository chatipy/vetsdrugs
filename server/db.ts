import fs from 'fs/promises';
import path from 'path';

const dbPath = path.join(process.cwd(), 'database.json');

export let Drug: any = {
  data: [],
  async findAll({ where }: any = {}) {
    await loadDb();
    let results = this.data;
    if (where && where[Symbol.for('or')]) {
      const conditions = where[Symbol.for('or')];
      results = results.filter((drug: any) => {
        return conditions.some((cond: any) => {
          const key = Object.keys(cond)[0];
          const likeVal = Object.values(cond[key])[0] as string;
          const searchStr = likeVal.replace(/%/g, '').toLowerCase();
          return drug[key] && typeof drug[key] === 'string' && drug[key].toLowerCase().includes(searchStr);
        });
      });
    }
    return results;
  },
  async count() {
    await loadDb();
    return this.data.length;
  },
  async bulkCreate(records: any[]) {
    await loadDb();
    this.data.push(...records);
    await saveDb();
  },
  async create(record: any) {
    await loadDb();
    const maxId = this.data.reduce((max: number, d: any) => d.id > max ? d.id : max, 0);
    const newDrug = { id: maxId + 1, ...record };
    this.data.push(newDrug);
    await saveDb();
    return newDrug;
  },
  async update(id: number, updates: any) {
    await loadDb();
    const index = this.data.findIndex((d: any) => d.id === id);
    if (index !== -1) {
      this.data[index] = { ...this.data[index], ...updates, id };
      await saveDb();
      return this.data[index];
    }
    return null;
  },
  async delete(id: number) {
    await loadDb();
    const index = this.data.findIndex((d: any) => d.id === id);
    if (index !== -1) {
      const deleted = this.data.splice(index, 1);
      await saveDb();
      return deleted[0];
    }
    return null;
  }
};

export let User: any = {
  data: []
};

async function loadDb() {
  try {
    const content = await fs.readFile(dbPath, 'utf-8');
    const parsed = JSON.parse(content);
    Drug.data = parsed.drugs || [];
    User.data = parsed.users || [];
  } catch (err) {
    // File doesn't exist or is invalid, use empty defaults
  }
}

async function saveDb() {
  const content = JSON.stringify({
    drugs: Drug.data,
    users: User.data
  }, null, 2);
  await fs.writeFile(dbPath, content, 'utf-8');
}

export async function setupMockDb() {
  await loadDb();
  console.log("Database initialized (JSON file on database.json).");

  // Seed data if empty
  if (Drug.data.length === 0) {
    await Drug.bulkCreate([
      { id: 1, name: "Amoxicillin Forte", generic: "Amoxicillin Trihydrate", class: "Antibiotic", species: ["Canine", "Feline", "Bovine"] },
      { id: 2, name: "Rimadyl", generic: "Carprofen", class: "NSAID", species: ["Canine"] },
      { id: 3, name: "Metacam", generic: "Meloxicam", class: "NSAID", species: ["Canine", "Feline"] }
    ]);
  }
}

export default { Drug, User };


