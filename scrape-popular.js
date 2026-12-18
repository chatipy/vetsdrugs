import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { PDFParse } = require('pdf-parse');

const DB_PATH = path.resolve('database.json');

const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9'
};

async function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function slugify(text) {
    return text.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

function extractSpecies(text) {
    const species = [];
    const lower = text.toLowerCase();
    if (lower.includes('cattle') || lower.includes('cow') || lower.includes('buffalo') || lower.includes('bovine') || lower.includes('calf') || lower.includes('calves') || lower.includes('animal') || lower.includes('livestock') || lower.includes('horse') || lower.includes('equine') || lower.includes('sheep') || lower.includes('goat')) {
        if (lower.includes('cattle') || lower.includes('cow') || lower.includes('buffalo') || lower.includes('bovine') || lower.includes('calf')) {
            species.push('Bovine');
        }
        if (lower.includes('sheep')) {
            species.push('Sheep');
        }
        if (lower.includes('goat')) {
            species.push('Goats');
        }
        if (lower.includes('horse') || lower.includes('equine')) {
            species.push('Equine');
        }
    }
    if (lower.includes('pig') || lower.includes('porcine') || lower.includes('swine')) {
        species.push('Pigs');
    }
    if (lower.includes('poultry') || lower.includes('chicken') || lower.includes('bird') || lower.includes('duck') || lower.includes('layer') || lower.includes('broiler')) {
        species.push('Poultry');
    }
    if (lower.includes('dog') || lower.includes('canine') || lower.includes('puppy') || lower.includes('pet')) {
        species.push('Canine');
    }
    if (lower.includes('cat') || lower.includes('feline') || lower.includes('kitten')) {
        species.push('Feline');
    }
    if (species.length === 0) {
        species.push('Livestock');
    }
    return [...new Set(species)];
}

async function scrapePopular() {
    console.log('=== STARTING POPULAR PHARMA AGROVET SCRAPER ===');
    
    const listUrl = 'https://www.popular-pharma.com/product/agrovet';
    console.log(`Fetching AgroVet listing from: ${listUrl}`);
    
    const productLinksMap = new Map(); // name -> pdfLink

    try {
        const res = await fetch(listUrl, { headers });
        if (!res.ok) {
            throw new Error(`Failed to fetch listing: ${res.statusText}`);
        }
        
        const html = await res.text();
        const $ = cheerio.load(html);
        
        // Popular Pharma uses layout headers or grids to group brands. Let's find h3/h4/elements
        // Based on our fetched content structure:
        // ### Alarvet
        // [View PDF](https://cdn.prod.website-files.com/...)
        // [Learn More](https://www.popular-pharma.com/products/...)
        
        // Let's scrape the main page grids or text cards:
        $('h3').each((i, h3El) => {
            const nameText = $(h3El).text().trim();
            // Ignore generic site layout headers
            if (!nameText || nameText.toLowerCase().includes('about') || nameText.toLowerCase().includes('product') || 
                nameText.toLowerCase().includes('facilities') || nameText.toLowerCase().includes('global') || 
                nameText.toLowerCase().includes('toll') || nameText.toLowerCase().includes('accreditions') || 
                nameText.toLowerCase().includes('news') || nameText.toLowerCase().includes('career') || 
                nameText.toLowerCase().includes('contact') || nameText.includes('+88') || nameText.includes('@')) {
                return;
            }

            // Find associated View PDF links nearby
            let pdfLink = '';
            // Look for subsequent a tags that have .pdf extension
            const nextEl = $(h3El).nextAll('a[href*=".pdf"]').first();
            if (nextEl.length > 0) {
                pdfLink = nextEl.attr('href');
            } else {
                // Check siblings or parents
                pdfLink = $(h3El).parent().find('a[href*=".pdf"]').first().attr('href');
            }

            if (pdfLink && pdfLink.toLowerCase().endsWith('.pdf')) {
                const cleanName = nameText.replace(/®/g, '').replace(/™/g, '').replace(/plus/i, 'Plus').replace(/inj/i, 'Inj').replace(/vet/i, 'Vet').trim();
                productLinksMap.set(cleanName, pdfLink);
            }
        });
        
        console.log(`Successfully mapped ${productLinksMap.size} unique products with valid PDF links.`);
    } catch (err) {
        console.error('Error crawling Popular Pharma AgroVet main page:', err);
        return;
    }

    const products = Array.from(productLinksMap.entries()).map(([name, pdfLink]) => ({ name, pdfLink }));
    
    // Read existing database.json
    let existingDrugs = [];
    try {
        const dbContent = await fs.readFile(DB_PATH, 'utf-8');
        const parsed = JSON.parse(dbContent);
        existingDrugs = parsed.drugs || [];
    } catch (e) {
        console.log('No existing database.json found, creating empty array.');
    }

    let currentId = Math.max(300, ...existingDrugs.map(d => d.id)) + 1;
    const scrapedDrugs = [];

    for (let i = 0; i < products.length; i++) {
        const prod = products[i];
        
        // Incremental check: Skip if already in database and fully enriched
        const existing = existingDrugs.find(d => {
            const name1 = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            const name2 = prod.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            return name1 === name2 || slugify(d.name) === slugify(prod.name);
        });

        if (existing && existing.manufacturer === 'Popular Pharmaceuticals PLC' && existing.composition && existing.composition !== 'Refer to prescribing details.') {
            console.log(`[${i+1}/${products.length}] ${prod.name} already enriched. Skipping.`);
            continue;
        }

        try {
            console.log(`\n--- [${i+1}/${products.length}] Enriching Popular Pharma Drug: ${prod.name} ---`);
            console.log(`Downloading & Parsing PDF: ${prod.pdfLink}`);

            let composition = 'Refer to prescribing details.';
            let indications = [];
            let dosageStr = '';
            let contraindications = 'Do not use in animals known to be hypersensitive to active ingredients.';
            let sideEffects = 'Generally well tolerated when administered according to recommended dosage.';
            let withdrawal = {
                meat: 'Refer to packaging',
                milk: 'Refer to packaging'
            };

            const parser = new PDFParse({ url: prod.pdfLink });
            const pdfResult = await parser.getText();
            await parser.destroy();

            const pdfText = pdfResult.text || '';
            console.log(`Successfully parsed PDF text. Length: ${pdfText.length} chars.`);

            // Extract Composition
            const compMatch = pdfText.match(/Composition\s*([\s\S]*?)(Pharmacology|Indications|Dosage|Each\s+\d+|Use\s+in|Administration)/i) || 
                              pdfText.match(/Each\s+[\s\S]*?\s+contains\s*([\s\S]*?)(Pharmacology|Indications|Dosage|Use\s+in)/i);
            if (compMatch) {
                composition = compMatch[0].trim().replace(/\s+/g, ' ');
            } else {
                // fall back to a substring search if composition is mentioned
                const idx = pdfText.toLowerCase().indexOf('composition');
                if (idx !== -1) {
                    composition = pdfText.substring(idx, idx + 150).trim().replace(/\s+/g, ' ');
                }
            }

            // Extract Indications
            const indMatch = pdfText.match(/Indications\s*([\s\S]*?)(Dosage|Administration|Contraindication|Contra-indication|Precaution|Warning|Side)/i) ||
                             pdfText.match(/Indication\s*([\s\S]*?)(Dosage|Administration|Contraindication|Contra-indication|Precaution|Warning|Side)/i);
            if (indMatch) {
                const parsedInds = indMatch[1].trim().split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                if (parsedInds.length > 0) indications = parsedInds;
            }

            // Extract Dosage and Administration
            const doseMatch = pdfText.match(/Dosage\s*&\s*Administration\s*([\s\S]*?)(Contraindication|Contra-indication|Warning|Side|Precaution|Withdrawal|Storage|Pack)/i) ||
                              pdfText.match(/Dosage\s*and\s*Administration\s*([\s\S]*?)(Contraindication|Contra-indication|Warning|Side|Precaution|Withdrawal|Storage|Pack)/i) ||
                              pdfText.match(/Dosage\s*([\s\S]*?)(Contraindication|Contra-indication|Warning|Side|Precaution|Withdrawal|Storage|Pack)/i);
            if (doseMatch) {
                dosageStr = doseMatch[1].trim();
            }

            // Extract Contraindications
            const contraMatch = pdfText.match(/(Contraindication[s]?|Contra-indication[s]?)\s*([\s\S]*?)(Warning|Precaution|Side|Use in|Drug|Withdrawal|Storage|Pack)/i);
            if (contraMatch) {
                contraindications = contraMatch[2].trim().replace(/\s+/g, ' ');
            }

            // Extract Side Effects
            const sideMatch = pdfText.match(/(Side\s+effect[s]?|Adverse\s+reaction[s]?)\s*([\s\S]*?)(Warning|Precaution|Use in|Pregnancy|Drug|Overdose|Withdrawal|Storage|Pack)/i);
            if (sideMatch) {
                sideEffects = sideMatch[2].trim().replace(/\s+/g, ' ');
            }

            // Extract Withdrawal Time
            const withdrawalMatch = pdfText.match(/Withdrawal\s*time[s]?\s*([\s\S]*?)(Storage|Presentation|Packing|Keep)/i) ||
                                    pdfText.match(/Withdrawal\s*period[s]?\s*([\s\S]*?)(Storage|Presentation|Packing|Keep)/i) ||
                                    pdfText.match(/Withdrawal\s*[\s\S]*?\s*[:\s-]\s*([\s\S]*?)(Storage|Presentation|Packing|Keep)/i);
            if (withdrawalMatch) {
                const wText = withdrawalMatch[1].trim().replace(/\s+/g, ' ');
                if (wText.toLowerCase().includes('meat') || wText.toLowerCase().includes('milk')) {
                    const meatMatch = wText.match(/Meat\s*[^:\d]*[:\s-]*(\d+\s*day[s]?|zero|0\s*day[s]?)/i) || wText.match(/Meat\s*[^:\d]*[:\s-]*([^,.\n]+)/i);
                    const milkMatch = wText.match(/Milk\s*[^:\d]*[:\s-]*(\d+\s*day[s]?|zero|0\s*day[s]?)/i) || wText.match(/Milk\s*[^:\d]*[:\s-]*([^,.\n]+)/i);
                    withdrawal = {
                        meat: meatMatch ? meatMatch[1].trim() : wText,
                        milk: milkMatch ? milkMatch[1].trim() : wText
                    };
                } else {
                    withdrawal = {
                        meat: wText,
                        milk: wText
                    };
                }
            }

            // Extract Generic Name if possible
            let generic = 'Veterinary Formula';
            const genericLines = pdfText.split('\n').map(l => l.trim()).filter(l => l.length > 2);
            // Typically the second line under product name is generic name
            if (genericLines.length > 1) {
                const potentialGen = genericLines[1];
                if (potentialGen && !potentialGen.toLowerCase().includes('composition') && potentialGen.length < 50) {
                    generic = potentialGen.replace(/®/g, '').replace(/™/g, '').trim();
                }
            }

            // Map species
            const speciesList = extractSpecies(dosageStr + ' ' + (indications.join(' ')));
            
            // Format dosage objects
            const dosage = [];
            if (dosageStr) {
                speciesList.forEach(sp => {
                    dosage.push({
                        species: sp,
                        route: dosageStr.toLowerCase().includes('iv') ? 'Slow IV' : 
                               dosageStr.toLowerCase().includes('im') ? 'IM' : 
                               dosageStr.toLowerCase().includes('sc') ? 'SC' : 'Oral',
                        rate: dosageStr.length > 150 ? dosageStr.substring(0, 147) + '...' : dosageStr
                    });
                });
            }

            const drug = {
                id: existing ? existing.id : currentId++,
                name: prod.name,
                generic: generic,
                class: 'Veterinary Product',
                species: speciesList,
                composition: composition.replace(/\s+/g, ' '),
                manufacturer: 'Popular Pharmaceuticals PLC',
                dosage: dosage.length > 0 ? dosage : [{ species: 'Livestock', route: 'Refer to label', rate: 'As directed' }],
                withdrawal: withdrawal,
                indications: indications.length > 0 ? indications.map(ind => ind.replace(/\s+/g, ' ')) : ['Please refer to prescribing details for specific indications.'],
                contraindications: contraindications.replace(/\s+/g, ' '),
                sideEffects: sideEffects.replace(/\s+/g, ' ')
            };

            if (existing) {
                Object.assign(existing, drug);
                console.log(`Enriched existing drug: ${drug.name}`);
            } else {
                scrapedDrugs.push(drug);
                console.log(`Added new drug: ${drug.name} (${drug.generic})`);
            }

            // Incremental write to ensure progress is saved
            const allDrugs = [...existingDrugs, ...scrapedDrugs];
            // De-duplicate
            const uniqueDrugs = [];
            const seenIds = new Set();
            for (const d of allDrugs) {
                if (!seenIds.has(d.id)) {
                    seenIds.add(d.id);
                    uniqueDrugs.push(d);
                }
            }
            await fs.writeFile(DB_PATH, JSON.stringify({ drugs: uniqueDrugs, users: [] }, null, 2));

            await delay(1200); // Politeness delay
        } catch (err) {
            console.error(`Error scraping detail page ${prod.name}:`, err);
            await delay(2000);
        }
    }

    console.log(`\n=== SCRAPE COMPLETE! CURRENT TOTAL DRUGS: ${existingDrugs.length + scrapedDrugs.length} ===`);
}

scrapePopular().catch(console.error);
