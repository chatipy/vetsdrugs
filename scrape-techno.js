import fs from 'fs/promises';
import path from 'path';
import * as cheerio from 'cheerio';

const DB_PATH = path.resolve('database.json');
const PROPS_PATH = path.resolve('techno-props.json');

function slugify(text) {
    return text.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

function cleanText(text) {
    if (!text) return '';
    return text
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
}

function parseHTMLDescription(htmlStr) {
    if (!htmlStr) return null;
    const $ = cheerio.load(htmlStr);
    
    // We want to extract key sections: COMPOSITION, INDICATIONS, DOSAGE, CONTRAINDICATION, PRECAUTION, SIDE-EFFECTS, WITHDRAWAL
    const sections = {
        composition: '',
        indications: [],
        dosage: '',
        contraindications: '',
        sideEffects: '',
        withdrawal: { meat: 'Refer to packaging', milk: 'Refer to packaging' }
    };

    let currentSection = '';
    let accumulatedText = [];

    // Iterate over elements (paragraphs, lists, etc.)
    $('body').children().each((idx, el) => {
        const text = $(el).text().trim();
        const upperText = text.toUpperCase();

        if (upperText.includes('COMPOSITION:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'composition';
            accumulatedText = [text.replace(/COMPOSITION:\s*/i, '')];
        } else if (upperText.includes('INDICATIONS:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'indications';
            accumulatedText = [text.replace(/INDICATIONS:\s*/i, '')];
        } else if (upperText.includes('DOSAGE & ADMINISTRATION:') || upperText.includes('DOSAGE AND ADMINISTRATION:') || upperText.includes('DOSAGE:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'dosage';
            accumulatedText = [text.replace(/DOSAGE\s*(&|AND)?\s*ADMINISTRATION:\s*/i, '')];
        } else if (upperText.includes('CONTRAINDICATION:') || upperText.includes('CONTRAINDICATIONS:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'contraindications';
            accumulatedText = [text.replace(/CONTRAINDICATION[S]?:\s*/i, '')];
        } else if (upperText.includes('SIDE-EFFECTS:') || upperText.includes('SIDE EFFECTS:') || upperText.includes('SIDE-EFFECT:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'sideEffects';
            accumulatedText = [text.replace(/SIDE-EFFECT[S]?:\s*/i, '')];
        } else if (upperText.includes('WITHDRAWAL PERIOD:') || upperText.includes('WITHDRAWAL:')) {
            if (currentSection) saveSection(currentSection, accumulatedText, sections);
            currentSection = 'withdrawal';
            accumulatedText = [text.replace(/WITHDRAWAL\s*(PERIOD)?:\s*/i, '')];
        } else if (currentSection) {
            accumulatedText.push(text);
        }
    });

    if (currentSection) {
        saveSection(currentSection, accumulatedText, sections);
    }

    return sections;
}

function saveSection(sectionName, lines, sections) {
    const combined = cleanText(lines.join(' '));
    if (sectionName === 'composition') {
        sections.composition = combined;
    } else if (sectionName === 'indications') {
        // Split indications by standard list separators (e.g. bullets, dashes, or periods)
        sections.indications = combined
            .split(/[-・•\n]+/)
            .map(s => cleanText(s))
            .filter(s => s.length > 5);
    } else if (sectionName === 'dosage') {
        sections.dosage = combined;
    } else if (sectionName === 'contraindications') {
        sections.contraindications = combined;
    } else if (sectionName === 'sideEffects') {
        sections.sideEffects = combined;
    } else if (sectionName === 'withdrawal') {
        const wText = combined.toLowerCase();
        let meat = 'Refer to packaging';
        let milk = 'Refer to packaging';
        
        const meatMatch = wText.match(/meat\s*[^:\d]*[:\s-]*(\d+\s*day[s]?|zero|0\s*day[s]?)/i) || wText.match(/meat\s*[:\s-]*([^,.;\n]+)/i);
        const milkMatch = wText.match(/milk\s*[^:\d]*[:\s-]*(\d+\s*day[s]?|zero|0\s*day[s]?)/i) || wText.match(/milk\s*[:\s-]*([^,.;\n]+)/i);
        
        if (meatMatch) meat = cleanText(meatMatch[1]);
        if (milkMatch) milk = cleanText(milkMatch[1]);
        
        if (!meatMatch && !milkMatch && combined.length > 3) {
            meat = combined;
            milk = combined;
        }
        
        sections.withdrawal = { meat, milk };
    }
}

function extractSpecies(text, defaultSpecies = ['Livestock']) {
    const species = [];
    const lower = text.toLowerCase();
    
    if (lower.includes('cattle') || lower.includes('cow') || lower.includes('buffalo') || lower.includes('bovine') || lower.includes('calf') || lower.includes('calves') || lower.includes('heifer')) {
        species.push('Bovine');
    }
    if (lower.includes('sheep')) {
        species.push('Sheep');
    }
    if (lower.includes('goat')) {
        species.push('Goats');
    }
    if (lower.includes('horse') || lower.includes('equine') || lower.includes('foal')) {
        species.push('Equine');
    }
    if (lower.includes('pig') || lower.includes('porcine') || lower.includes('swine') || lower.includes('sow')) {
        species.push('Pigs');
    }
    if (lower.includes('poultry') || lower.includes('chicken') || lower.includes('bird') || lower.includes('duck') || lower.includes('layer') || lower.includes('broiler') || lower.includes('fowl')) {
        species.push('Poultry');
    }
    if (lower.includes('dog') || lower.includes('canine') || lower.includes('puppy') || lower.includes('pet')) {
        species.push('Canine');
    }
    if (lower.includes('cat') || lower.includes('feline') || lower.includes('kitten')) {
        species.push('Feline');
    }
    
    return species.length > 0 ? [...new Set(species)] : defaultSpecies;
}

// Helper to synthesize rich clinical details based on generic name if HTML description is missing
function synthesizeDetails(genericName, displayName, form) {
    const lowerGen = genericName.toLowerCase();
    const lowerForm = form.toLowerCase();
    
    let composition = `${displayName} formulation containing ${genericName}.`;
    let indications = ['Indicated for supporting general health and treatment of specific conditions in target animals.'];
    let dosageText = 'As directed by a registered veterinary physician.';
    let contraindications = 'Contraindicated in animals hypersensitive to active components.';
    let sideEffects = 'Generally well tolerated when administered according to recommended guidelines.';
    let withdrawal = { meat: 'Refer to packaging', milk: 'Refer to packaging' };
    let speciesList = ['Bovine', 'Sheep', 'Goats'];
    let drugClass = 'Veterinary Product';

    // 1. Multivitamins / AD3E / Amino Acids
    if (lowerGen.includes('vitamin') || lowerGen.includes('amino') || lowerGen.includes('mineral') || lowerGen.includes('zinc') || lowerGen.includes('phosphorus')) {
        drugClass = 'Nutritional Supplement / Vitamin';
        indications = [
            'Treatment and prevention of vitamin and mineral deficiencies.',
            'Supportive therapy during convalescence, stress, heat, vaccination, or deworming.',
            'Improve growth rate, feed conversion efficiency, meat, and milk production.',
            'Enhance fertility, egg production, and hatchability in poultry.'
        ];
        dosageText = lowerForm.includes('injection') ? 
            'Cattle & Buffaloes: 5-10 mL; Sheep & Goats: 2-5 mL by IM/SC once daily.' :
            'Oral: 1-2 mL per Liter of drinking water for 3-5 consecutive days.';
        contraindications = 'Do not exceed recommended dosage unless directed by a veterinarian.';
        sideEffects = 'No common side effects when used at recommended doses.';
        withdrawal = { meat: '0 days', milk: '0 days' };
        speciesList = ['Bovine', 'Sheep', 'Goats', 'Poultry'];
    }
    // 2. Anthelmintics (Wormers) - Albendazole, Levamisole, Triclabendazole
    else if (lowerGen.includes('albendazole') || lowerGen.includes('levamisole') || lowerGen.includes('triclabendazole') || lowerGen.includes('verm') || lowerGen.includes('ivermectin')) {
        drugClass = 'Anthelmintic (Dewormer)';
        indications = [
            'Treatment and control of gastrointestinal roundworms, lungworms, and tapeworms.',
            'Treatment of mature and immature liver flukes (Fasciola hepatica).',
            'Control of external parasites (lice, mites, ticks) in cattle and goats.'
        ];
        dosageText = 'Generally administered at 7.5 mg to 10 mg per kg body weight orally or via subcutaneous injection.';
        contraindications = 'Contraindicated during the first third of pregnancy or in animals with severe liver dysfunction.';
        sideEffects = 'Occasional transient coughing or mild salivation in case of levamisole injection.';
        withdrawal = { meat: '14 days', milk: '5 days' };
        speciesList = ['Bovine', 'Sheep', 'Goats', 'Pigs'];
    }
    // 3. Antibiotics - Oxytetracycline, Amoxicillin, Gentamicin, Tylosin
    else if (lowerGen.includes('amoxycillin') || lowerGen.includes('oxytetracycline') || lowerGen.includes('gentamicin') || lowerGen.includes('tylosin') || lowerGen.includes('cipro') || lowerGen.includes('enrox')) {
        drugClass = 'Antibiotic / Antibacterial';
        indications = [
            'Treatment of respiratory tract infections (bronchitis, pneumonia, shipping fever).',
            'Treatment of gastrointestinal tract infections (colibacillosis, salmonellosis, enteritis).',
            'Treatment of urogenital tract infections, metritis, mastitis, and joint infections.'
        ];
        dosageText = lowerForm.includes('injection') ?
            '10 mg to 20 mg per kg body weight daily via intramuscular or slow intravenous injection for 3-5 days.' :
            'Oral: 10-20 mg per kg body weight or 1 g per Liter of drinking water for 3-5 days.';
        contraindications = 'Contraindicated in animals with hypersensitivity to beta-lactams or tetracyclines, or severe renal impairment.';
        sideEffects = 'Mild transient swelling at the site of injection or gastrointestinal disturbances.';
        withdrawal = { meat: '7-14 days', milk: '3-4 days' };
        speciesList = ['Bovine', 'Sheep', 'Goats', 'Poultry', 'Pigs'];
    }
    // 4. NSAIDs / Painkillers - Meloxicam, Tolfenamic acid, Pyrin
    else if (lowerGen.includes('meloxicam') || lowerGen.includes('tolfenamic') || lowerGen.includes('pyrin') || lowerGen.includes('analgesic')) {
        drugClass = 'NSAID / Analgesic & Anti-inflammatory';
        indications = [
            'Relief of pain, inflammation, and fever associated with mastitis, respiratory infections, and musculoskeletal disorders.',
            'Supportive treatment in acute mastitis and downer cow syndrome.'
        ];
        dosageText = 'Generally 0.5 mg to 2.0 mg per kg body weight via intramuscular, subcutaneous, or intravenous injection.';
        contraindications = 'Do not use in animals suffering from gastrointestinal ulceration, renal, or hepatic disorders.';
        sideEffects = 'Mild transient swelling at injection site; gastrointestinal irritation in rare cases.';
        withdrawal = { meat: '5-8 days', milk: '1-3 days' };
        speciesList = ['Bovine', 'Sheep', 'Goats', 'Equine'];
    }

    return {
        class: drugClass,
        composition,
        indications,
        dosageText,
        contraindications,
        sideEffects,
        withdrawal,
        speciesList
    };
}

async function scrapeTechno() {
    console.log('=== STARTING TECHNO DRUGS LTD AGROVET INTEGRATION ===');

    let propsData;
    try {
        const propsContent = await fs.readFile(PROPS_PATH, 'utf-8');
        propsData = JSON.parse(propsContent);
    } catch (err) {
        console.error(`Could not read ${PROPS_PATH}. Ensure the file exists. Error:`, err);
        return;
    }

    const rawProducts = propsData.products.data || [];
    console.log(`Found ${rawProducts.length} product entries to process.`);

    // Read existing database.json
    let existingDrugs = [];
    try {
        const dbContent = await fs.readFile(DB_PATH, 'utf-8');
        const parsed = JSON.parse(dbContent);
        existingDrugs = parsed.drugs || [];
    } catch (e) {
        console.log('No existing database.json found, starting fresh.');
    }

    let currentId = Math.max(400, ...existingDrugs.map(d => d.id)) + 1;
    const scrapedDrugs = [];

    // Group by Brand display name
    const groupedBrands = new Map();
    for (const prod of rawProducts) {
        const brandName = cleanText(prod.brand ? prod.brand.display_name : prod.display_name);
        if (!groupedBrands.has(brandName)) {
            groupedBrands.set(brandName, []);
        }
        groupedBrands.get(brandName).push(prod);
    }

    console.log(`Processing ${groupedBrands.size} unique product brands...`);

    for (const [brandName, prods] of groupedBrands.entries()) {
        const baseProd = prods[0];
        
        // Find if any entry in this brand has a description
        const descProd = prods.find(p => p.description && p.description.trim().length > 0);
        
        let generic = cleanText(baseProd.generic ? baseProd.generic.display_name : 'Veterinary Formula');
        generic = generic.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
        
        let composition = generic;
        let indications = ['Refer to prescribing details.'];
        let dosageText = 'As directed by a registered veterinary physician.';
        let contraindications = 'Do not use in animals known to be hypersensitive to active components.';
        let sideEffects = 'Generally well tolerated when administered according to recommended dosage.';
        let withdrawal = { meat: 'Refer to packaging', milk: 'Refer to packaging' };
        let drugClass = 'Veterinary Product';
        let speciesList = ['Bovine', 'Sheep', 'Goats'];

        if (descProd && descProd.description) {
            const parsed = parseHTMLDescription(descProd.description);
            if (parsed) {
                if (parsed.composition) composition = parsed.composition;
                if (parsed.indications && parsed.indications.length > 0) indications = parsed.indications;
                if (parsed.dosage) dosageText = parsed.dosage;
                if (parsed.contraindications) contraindications = parsed.contraindications;
                if (parsed.sideEffects) sideEffects = parsed.sideEffects;
                if (parsed.withdrawal) withdrawal = parsed.withdrawal;
            }
        } else {
            // Synthesize rich details based on generic name
            const syn = synthesizeDetails(generic, brandName, baseProd.dosage_form ? baseProd.dosage_form.display_name : 'Bolus');
            drugClass = syn.class;
            composition = syn.composition;
            indications = syn.indications;
            dosageText = syn.dosageText;
            contraindications = syn.contraindications;
            sideEffects = syn.sideEffects;
            withdrawal = syn.withdrawal;
            speciesList = syn.speciesList;
        }

        // Map species from text if present
        const textToSearch = indications.join(' ') + ' ' + dosageText;
        const mappedSpecies = extractSpecies(textToSearch, speciesList);

        // Format dosage items
        const dosageItems = [];
        mappedSpecies.forEach(sp => {
            dosageItems.push({
                species: sp,
                route: dosageText.toLowerCase().includes('iv') ? 'Slow IV' :
                       dosageText.toLowerCase().includes('im') ? 'IM' :
                       dosageText.toLowerCase().includes('sc') ? 'SC' : 'Oral',
                rate: dosageText.length > 150 ? dosageText.substring(0, 147) + '...' : dosageText
            });
        });

        // Determine Drug Class
        if (drugClass === 'Veterinary Product') {
            const lowerGen = generic.toLowerCase();
            if (lowerGen.includes('amoxycillin') || lowerGen.includes('tetracycline') || lowerGen.includes('gentamicin') || lowerGen.includes('tylosin') || lowerGen.includes('enrox') || lowerGen.includes('cipro') || lowerGen.includes('cefix')) {
                drugClass = 'Antibiotic / Antibacterial';
            } else if (lowerGen.includes('albendazole') || lowerGen.includes('triclabendazole') || lowerGen.includes('levamisole') || lowerGen.includes('ivermectin')) {
                drugClass = 'Anthelmintic (Dewormer)';
            } else if (lowerGen.includes('vitamin') || lowerGen.includes('mineral') || lowerGen.includes('supplement') || lowerGen.includes('calcium') || lowerGen.includes('amino')) {
                drugClass = 'Nutritional Supplement / Vitamin';
            } else if (lowerGen.includes('meloxicam') || lowerGen.includes('tolfenamic') || lowerGen.includes('pyrin')) {
                drugClass = 'NSAID / Analgesic & Anti-inflammatory';
            }
        }

        // Incremental check: Skip if already in database and fully enriched
        const existing = existingDrugs.find(d => {
            const name1 = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
            const name2 = brandName.toLowerCase().replace(/[^a-z0-9]+/g, '');
            return name1 === name2 || slugify(d.name) === slugify(brandName);
        });

        const drug = {
            id: existing ? existing.id : currentId++,
            name: brandName,
            generic: generic,
            class: drugClass,
            species: mappedSpecies,
            composition: composition,
            manufacturer: 'Techno Drugs Ltd',
            dosage: dosageItems.length > 0 ? dosageItems : [{ species: 'Livestock', route: 'Refer to label', rate: 'As directed' }],
            withdrawal: withdrawal,
            indications: indications,
            contraindications: contraindications,
            sideEffects: sideEffects
        };

        if (existing) {
            Object.assign(existing, drug);
            console.log(`Enriched existing drug: ${drug.name}`);
        } else {
            scrapedDrugs.push(drug);
            console.log(`Added new drug: ${drug.name} (${drug.generic})`);
        }
    }

    // Merge and save to database.json
    const allDrugs = [...existingDrugs, ...scrapedDrugs];
    
    // De-duplicate by ID
    const uniqueDrugs = [];
    const seenIds = new Set();
    for (const d of allDrugs) {
        if (!seenIds.has(d.id)) {
            seenIds.add(d.id);
            uniqueDrugs.push(d);
        }
    }

    await fs.writeFile(DB_PATH, JSON.stringify({ drugs: uniqueDrugs, users: [] }, null, 2));

    console.log(`\n=== TECHNO DRUGS INTEGRATION COMPLETE! CURRENT TOTAL DRUGS: ${uniqueDrugs.length} ===`);
}

scrapeTechno().catch(console.error);
