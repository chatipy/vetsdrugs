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
    if (lower.includes('cattle') || lower.includes('cow') || lower.includes('buffalo') || lower.includes('bovine') || lower.includes('calf') || lower.includes('calves') || lower.includes('animal') || lower.includes('livestock')) {
        species.push('Bovine');
    }
    if (lower.includes('pig') || lower.includes('porcine') || lower.includes('swine')) {
        species.push('Pigs');
    }
    if (lower.includes('sheep')) {
        species.push('Sheep');
    }
    if (lower.includes('goat')) {
        species.push('Goats');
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
    if (lower.includes('horse') || lower.includes('equine') || lower.includes('colt')) {
        species.push('Equine');
    }
    if (species.length === 0) {
        species.push('Livestock');
    }
    return [...new Set(species)];
}

async function scrapeSquare() {
    console.log('=== STARTING SQUARE PHARMA AGROVET SCRAPER ===');
    
    const chars = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'Y', 'Z'];
    const productLinksMap = new Map(); // url -> { name, generic }

    for (const char of chars) {
        const listUrl = `https://www.squarepharma.com.bd/products-by-tradename-agrovet-pesticides.php?type=agrovet&char=${char}`;
        console.log(`Fetching listing for letter [${char}]: ${listUrl}`);
        
        try {
            const res = await fetch(listUrl, { headers });
            if (!res.ok) {
                console.error(`Failed to fetch listing for ${char}: ${res.statusText}`);
                continue;
            }
            
            const html = await res.text();
            const $ = cheerio.load(html);
            
            $('h3').each((i, h3El) => {
                const nameText = $(h3El).text().trim();
                // Filter out non-product header text
                if (!nameText || nameText.toLowerCase().includes('about us') || nameText.toLowerCase().includes('products') || 
                    nameText.toLowerCase().includes('facilities') || nameText.toLowerCase().includes('investors') || 
                    nameText.toLowerCase().includes('media') || nameText.toLowerCase().includes('quick link')) {
                    return;
                }
                
                const h4El = $(h3El).next('h4');
                const generic = h4El.text().trim();
                
                let detailUrl = '';
                // Find associated Find More link
                const linkEl = $(h3El).nextAll('a[href*="product-details.php"]').first();
                if (linkEl.length > 0) {
                    detailUrl = linkEl.attr('href');
                } else {
                    detailUrl = $(h3El).parent().find('a[href*="product-details.php"]').first().attr('href');
                }
                
                if (detailUrl) {
                    const absoluteUrl = new URL(detailUrl, 'https://www.squarepharma.com.bd').href;
                    productLinksMap.set(absoluteUrl, {
                        name: nameText.replace(/®/g, '').replace(/™/g, '').trim(),
                        generic: generic.replace(/®/g, '').replace(/™/g, '').trim()
                    });
                }
            });
            
            console.log(`Letter [${char}] listing fetch complete. Current unique products: ${productLinksMap.size}`);
            await delay(1000); // Friendly politeness delay
        } catch (err) {
            console.error(`Error crawling letter ${char}:`, err);
        }
    }

    const products = Array.from(productLinksMap.entries()).map(([url, data]) => ({ url, ...data }));
    console.log(`\nFound total of ${products.length} Square AgroVet products to enrich.`);
    
    // Read existing database.json
    let existingDrugs = [];
    try {
        const dbContent = await fs.readFile(DB_PATH, 'utf-8');
        const parsed = JSON.parse(dbContent);
        existingDrugs = parsed.drugs || [];
    } catch (e) {
        console.log('No existing database.json found, creating empty array.');
    }

    let currentId = Math.max(200, ...existingDrugs.map(d => d.id)) + 1;
    const scrapedDrugs = [];

    for (let i = 0; i < products.length; i++) {
        const prod = products[i];
        
        // Incremental check: Skip if already in database and enriched
        const existing = existingDrugs.find(d => {
            const name1 = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            const name2 = prod.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            return name1 === name2 || slugify(d.name) === slugify(prod.name);
        });

        if (existing && existing.manufacturer === 'Square Pharmaceuticals PLC' && existing.composition && existing.composition !== 'Refer to prescribing details.') {
            console.log(`[${i+1}/${products.length}] ${prod.name} already enriched. Skipping.`);
            continue;
        }

        try {
            console.log(`\n--- [${i+1}/${products.length}] Enriching: ${prod.name} (${prod.url}) ---`);
            const detailRes = await fetch(prod.url, { headers });
            if (!detailRes.ok) {
                console.error(`Failed to fetch product details: ${prod.url}`);
                continue;
            }

            const detailHtml = await detailRes.text();
            const $$ = cheerio.load(detailHtml);

            let composition = 'Refer to prescribing details.';
            let indications = [];
            let dosageStr = '';
            let pdfLink = '';

            // Parse text details from page
            $$('p, div, span, td, li').each((idx, el) => {
                const text = $$(el).text().trim();
                
                if (/^Indication\s*:/i.test(text)) {
                    const parsedInd = text.replace(/^Indication\s*:/i, '').trim();
                    if (parsedInd) indications = parsedInd.split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                } else if (/^Dosage\s*&\s*Administration\s*:/i.test(text)) {
                    dosageStr = text.replace(/^Dosage\s*&\s*Administration\s*:/i, '').trim();
                } else if (/^Preparation\s*:/i.test(text)) {
                    composition = text.trim(); // use preparation/pack size as a helper
                }
            });

            // If we couldn't find indications/dosage by exact prefix, look for text content
            if (indications.length === 0) {
                $$('p, div, span, td, li').each((idx, el) => {
                    const text = $$(el).text().trim();
                    if (text.startsWith('Indication:') && text.length > 20) {
                        indications = text.replace('Indication:', '').trim().split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                    }
                });
            }
            if (!dosageStr) {
                $$('p, div, span, td, li').each((idx, el) => {
                    const text = $$(el).text().trim();
                    if (text.startsWith('Dosage & Administration:') && text.length > 20) {
                        dosageStr = text.replace('Dosage & Administration:', '').trim();
                    }
                });
            }

            // Find Prescribing Details PDF (ensure we target the real prescribing link)
            $$('a').each((idx, el) => {
                const text = $$(el).text().trim().toLowerCase();
                const href = $$(el).attr('href');
                if (href && href.toLowerCase().endsWith('.pdf')) {
                    if (text.includes('prescribing') || text.includes('details') || href.toLowerCase().includes('/downloads/')) {
                        pdfLink = new URL(href, 'https://www.squarepharma.com.bd').href;
                    }
                }
            });

            let contraindications = 'Do not use in animals known to be hypersensitive to active ingredients.';
            let sideEffects = 'Generally well tolerated when administered according to recommended dosage.';
            let withdrawal = {
                meat: 'Refer to packaging',
                milk: 'Refer to packaging'
            };

            // High fidelity PDF parsing using the magical pre-loaded PDFParse
            if (pdfLink) {
                try {
                    console.log(`Prescribing PDF found: ${pdfLink}`);
                    const parser = new PDFParse({ url: pdfLink });
                    const pdfResult = await parser.getText();
                    await parser.destroy();

                    const pdfText = pdfResult.text || '';
                    console.log(`Successfully parsed PDF text. Length: ${pdfText.length} chars.`);

                    // Extract Composition
                    const compMatch = pdfText.match(/Composition\s*([\s\S]*?)(Pharmacology|Indications|Each\s+\d+|Dosage)/i) || 
                                      pdfText.match(/Each\s+[\s\S]*?\s+contains\s*([\s\S]*?)(Pharmacology|Indications|Dosage)/i);
                    if (compMatch) {
                        composition = compMatch[0].trim().replace(/\s+/g, ' ');
                    }

                    // Extract Indications
                    const indMatch = pdfText.match(/Indications\s*([\s\S]*?)(Dosage|Administration|Contraindication)/i) ||
                                     pdfText.match(/Indication\s*([\s\S]*?)(Dosage|Administration|Contraindication)/i);
                    if (indMatch) {
                        const parsedInds = indMatch[1].trim().split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                        if (parsedInds.length > 0) indications = parsedInds;
                    }

                    // Extract Dosage and Administration
                    const doseMatch = pdfText.match(/Dosage\s*&\s*Administration\s*([\s\S]*?)(Contraindication|Warning|Side)/i) ||
                                      pdfText.match(/Dosage\s*and\s*Administration\s*([\s\S]*?)(Contraindication|Warning|Side)/i);
                    if (doseMatch) {
                        dosageStr = doseMatch[1].trim();
                    }

                    // Extract Contraindications
                    const contraMatch = pdfText.match(/Contraindication\s*([\s\S]*?)(Warning|Side|Use in|Drug)/i) ||
                                        pdfText.match(/Contraindications\s*([\s\S]*?)(Warning|Side|Use in|Drug)/i);
                    if (contraMatch) {
                        contraindications = contraMatch[1].trim().replace(/\s+/g, ' ');
                    }

                    // Extract Side Effects
                    const sideMatch = pdfText.match(/Side\s*effects\s*([\s\S]*?)(Use in|Pregnancy|Drug|Overdose)/i) ||
                                      pdfText.match(/Side\s*effect\s*([\s\S]*?)(Use in|Pregnancy|Drug|Overdose)/i);
                    if (sideMatch) {
                        sideEffects = sideMatch[1].trim().replace(/\s+/g, ' ');
                    }

                    // Extract Withdrawal Time
                    const withdrawalMatch = pdfText.match(/Withdrawal\s*time\s*([\s\S]*?)(Storage|Packing|Keep)/i) ||
                                            pdfText.match(/Withdrawal\s*period\s*([\s\S]*?)(Storage|Packing|Keep)/i);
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
                } catch (pdfErr) {
                    console.error(`Failed to parse PDF for ${prod.name}:`, pdfErr.message);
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
                generic: prod.generic || 'Veterinary Formula',
                class: 'Veterinary Product',
                species: speciesList,
                composition: composition.replace(/\s+/g, ' '),
                manufacturer: 'Square Pharmaceuticals PLC',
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

scrapeSquare().catch(console.error);
