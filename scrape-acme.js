import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';
import { PDFParse } from 'pdf-parse';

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
    if (lower.includes('cattle') || lower.includes('cow') || lower.includes('buffalo') || lower.includes('bovine') || lower.includes('calf') || lower.includes('calves')) {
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
    if (lower.includes('poultry') || lower.includes('chicken') || lower.includes('bird') || lower.includes('duck')) {
        species.push('Poultry');
    }
    if (lower.includes('dog') || lower.includes('canine') || lower.includes('puppy')) {
        species.push('Canine');
    }
    if (lower.includes('cat') || lower.includes('feline') || lower.includes('kitten')) {
        species.push('Feline');
    }
    if (lower.includes('horse') || lower.includes('equine')) {
        species.push('Equine');
    }
    if (species.length === 0) {
        species.push('Livestock');
    }
    return [...new Set(species)];
}

async function scrapeAcme() {
    console.log('Fetching Acme Veterinary Brands page...');
    const res = await fetch('https://www.acmeglobal.com/products/veterinary/brand/', { headers });
    if (!res.ok) {
        throw new Error(`Failed to fetch brands page: ${res.statusText}`);
    }
    
    const html = await res.text();
    const $ = cheerio.load(html);
    
    const productLinks = new Set();
    $('a').each((i, el) => {
        const href = $(el).attr('href');
        if (href && href.startsWith('https://www.acmeglobal.com/products/veterinary/brand/') && href !== 'https://www.acmeglobal.com/products/veterinary/brand/') {
            productLinks.add(href);
        }
    });

    const links = Array.from(productLinks);
    console.log(`Found ${links.length} potential veterinary product links.`);
    
    // Read existing database.json
    let existingDrugs = [];
    try {
        const dbContent = await fs.readFile(DB_PATH, 'utf-8');
        const parsed = JSON.parse(dbContent);
        existingDrugs = parsed.drugs || [];
    } catch (e) {
        console.log('No existing database.json or failed to read, starting fresh.');
    }

    const scrapedDrugs = [];
    let currentId = Math.max(3, ...existingDrugs.map(d => d.id)) + 1;

    // Scrape all links incrementally!
    console.log(`Starting detail pages scrape for up to ${links.length} products...`);

    for (let i = 0; i < links.length; i++) {
        const url = links[i];
        const brandSlug = url.substring(url.lastIndexOf('/') + 1);
        
        // Incremental check: Skip if already in database with rich details using fuzzy matching
        const existing = existingDrugs.find(d => {
            const name1 = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            const name2 = brandSlug.toLowerCase().replace(/[^a-z0-9]+/g, '');
            return name1.includes(name2) || name2.includes(name1) || slugify(d.name) === brandSlug;
        });

        if (existing && existing.composition && existing.composition !== 'Refer to prescribing details.' && existing.contraindications !== 'Do not use in animals known to be hypersensitive to active ingredients.') {
            console.log(`[${i+1}/${links.length}] Already scraped & enriched: ${brandSlug}. Skipping.`);
            continue;
        }

        try {
            console.log(`\n--- [${i+1}/${links.length}] Fetching details for: ${url} ---`);
            const detailRes = await fetch(url, { headers });
            if (!detailRes.ok) {
                console.error(`Failed to fetch (status ${detailRes.status}): ${url}`);
                continue;
            }
            
            const detailHtml = await detailRes.text();
            const $$ = cheerio.load(detailHtml);
            
            // Extract brand name from title tag using improved regex split
            const pageTitle = $$('title').text() || '';
            let name = pageTitle.split(/\s*-\s*ACME/i)[0].trim();
            if (!name || name.toLowerCase().includes('acme') || name.toLowerCase().includes('brand name')) {
                name = brandSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            }
            
            // Generic name is the first h2 or fallback
            const generic = $$('h2').first().text().trim() || brandSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            
            // Extract therapeutic class
            let therapeuticClass = 'Veterinary Product';
            $$('span.bg-primary-container').each((idx, el) => {
                therapeuticClass = $$(el).text().trim();
            });
            if (therapeuticClass === 'Veterinary Product') {
                const breadcrumbs = $$('.breadcrumbs, .breadcrumb').text();
                if (breadcrumbs) therapeuticClass = breadcrumbs.split('>').pop().trim();
            }

            // Fallback fields parsed from HTML details page
            let composition = '';
            let indications = [];
            let dosageStr = '';
            let pdfLink = '';

            $$('h3').each((idx, el) => {
                const headingText = $$(el).text().toLowerCase();
                const nextText = $$(el).next().text().trim();
                
                if (headingText.includes('composition')) {
                    composition = nextText;
                } else if (headingText.includes('indication')) {
                    indications = nextText.split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                } else if (headingText.includes('dosage')) {
                    dosageStr = nextText;
                }
            });

            if (!composition) {
                $$('p').each((idx, el) => {
                    const text = $$(el).text();
                    if (text.startsWith('Each') && text.includes('contains')) {
                        composition = text.trim();
                    }
                });
            }

            // Search for PDF prescribing details
            $$('a').each((idx, el) => {
                const href = $$(el).attr('href');
                if (href && href.endsWith('.pdf')) {
                    pdfLink = href;
                }
            });

            // Heuristics for other fields
            let contraindications = 'Do not use in animals known to be hypersensitive to active ingredients.';
            let sideEffects = 'Generally well tolerated when administered according to recommended dosage.';
            let withdrawal = {
                meat: 'Refer to packaging',
                milk: 'Refer to packaging'
            };

            // If a prescribing details PDF is present, download and extract high-fidelity info!
            if (pdfLink) {
                console.log(`Found PDF Link: ${pdfLink}. Starting PDF extraction...`);
                try {
                    const parser = new PDFParse({ url: pdfLink });
                    const pdfResult = await parser.getText();
                    await parser.destroy();
                    
                    const text = pdfResult.text || '';
                    console.log(`Successfully parsed PDF text of size: ${text.length} chars`);

                    // 1. Extract Composition
                    const compMatch = text.match(/Composition\s*([\s\S]*?)(Pharmacology|Indications|Each\s+\d+\s+ml\s+contains)/i) || 
                                      text.match(/Each\s+[\s\S]*?\s+contains\s*([\s\S]*?)(Pharmacology|Indications|Dosage)/i);
                    if (compMatch) {
                        composition = compMatch[0].trim().replace(/\s+/g, ' ');
                    }

                    // 2. Extract Indications
                    const indMatch = text.match(/Indications\s*([\s\S]*?)(Dosage|Administration|Contraindication)/i) ||
                                     text.match(/Indication\s*([\s\S]*?)(Dosage|Administration|Contraindication)/i);
                    if (indMatch) {
                        indications = indMatch[1].trim().split(/[.・\n]+/).map(s => s.trim()).filter(s => s.length > 5);
                    }

                    // 3. Extract Dosage and Administration
                    const doseMatch = text.match(/Dosage\s*&\s*Administration\s*([\s\S]*?)(Contraindication|Warning|Side)/i) ||
                                      text.match(/Dosage\s*and\s*Administration\s*([\s\S]*?)(Contraindication|Warning|Side)/i);
                    if (doseMatch) {
                        dosageStr = doseMatch[1].trim();
                    }

                    // 4. Extract Contraindications
                    const contraMatch = text.match(/Contraindication\s*([\s\S]*?)(Warning|Side|Use in|Drug)/i) ||
                                        text.match(/Contraindications\s*([\s\S]*?)(Warning|Side|Use in|Drug)/i);
                    if (contraMatch) {
                        contraindications = contraMatch[1].trim().replace(/\s+/g, ' ');
                    }

                    // 5. Extract Side Effects
                    const sideMatch = text.match(/Side\s*effects\s*([\s\S]*?)(Use in|Pregnancy|Drug|Overdose)/i) ||
                                      text.match(/Side\s*effect\s*([\s\S]*?)(Use in|Pregnancy|Drug|Overdose)/i);
                    if (sideMatch) {
                        sideEffects = sideMatch[1].trim().replace(/\s+/g, ' ');
                    }

                    // 6. Extract Withdrawal Time
                    const withdrawalMatch = text.match(/Withdrawal\s*time\s*([\s\S]*?)(Storage|Packing|Keep)/i) ||
                                            text.match(/Withdrawal\s*period\s*([\s\S]*?)(Storage|Packing|Keep)/i);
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
                    console.error(`Failed to parse PDF for ${name}:`, pdfErr);
                }
            }

            // Map dosage details
            const speciesList = extractSpecies(dosageStr + ' ' + (indications.join(' ')));
            
            const dosage = [];
            if (dosageStr) {
                speciesList.forEach(sp => {
                    dosage.push({
                        species: sp,
                        route: dosageStr.toLowerCase().includes('iv') ? 'Slow IV' : 
                               dosageStr.toLowerCase().includes('im') ? 'IM' : 
                               dosageStr.toLowerCase().includes('sc') ? 'SC' : 'Oral',
                        rate: dosageStr.length > 80 ? dosageStr.substring(0, 77) + '...' : dosageStr
                    });
                });
            }

            const drug = {
                id: currentId++,
                name: name.replace(/\s+/g, ' '),
                generic: generic.replace(/\s+/g, ' '),
                class: therapeuticClass,
                species: speciesList,
                composition: composition || 'Refer to prescribing details.',
                manufacturer: 'The ACME Laboratories Ltd.',
                dosage: dosage.length > 0 ? dosage : [{ species: 'Livestock', route: 'Refer to label', rate: 'As directed' }],
                withdrawal: withdrawal,
                indications: indications.length > 0 ? indications : ['Please refer to prescribing details for specific indications.'],
                contraindications: contraindications,
                sideEffects: sideEffects
            };

            // If it exists in the original DB, overwrite it with high-fidelity parsed values.
            // Otherwise, push it to scrapedDrugs!
            if (existing) {
                // Update existing record fields in-place
                Object.assign(existing, drug, { id: existing.id }); // Keep original ID
                console.log(`Successfully updated existing drug with high-fidelity PDF data: ${drug.name}`);
            } else {
                scrapedDrugs.push(drug);
                console.log(`Successfully scraped & enriched new drug: ${drug.name} (${drug.generic})`);
            }
            
            // Respectful delay
            await delay(1200);
        } catch (err) {
            console.error(`Error scraping ${url}:`, err);
            await delay(2000); // Wait longer on error
        }

        // Save progress after each successful scrape to keep DB resilient!
        const mergedDrugs = [...existingDrugs, ...scrapedDrugs];
        const uniqueDrugs = [];
        const seenIds = new Set();
        for (const d of mergedDrugs) {
            if (!seenIds.has(d.id)) {
                seenIds.add(d.id);
                uniqueDrugs.push(d);
            }
        }
        await fs.writeFile(DB_PATH, JSON.stringify({ drugs: uniqueDrugs, users: [] }, null, 2));
    }

    console.log(`\nIncremental scraping complete! Current total drugs in DB: ${Math.max(...existingDrugs.map(d => d.id)) + scrapedDrugs.length}`);
}

scrapeAcme().catch(console.error);
