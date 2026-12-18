import { randomUUID } from "crypto";
import { runScraperJob } from "./job";

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface ScraperJob {
  id: string;
  sourceUrl: string;
  status: JobStatus;
  error?: string;
  retries: number;
  maxRetries: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'critical';
  jobId?: string;
  read: boolean;
  timestamp: string;
}

const jobs: Record<string, ScraperJob> = {};
export const scraperNotifications: AppNotification[] = [];

export function getJobs() {
    return Object.values(jobs).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getNotifications() {
    return scraperNotifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function addNotification(message: string, type: AppNotification['type'], jobId?: string) {
    scraperNotifications.unshift({
        id: randomUUID(),
        message,
        type,
        jobId,
        read: false,
        timestamp: new Date().toISOString()
    });
}

export function createJob(sourceUrl: string): ScraperJob {
    const id = randomUUID();
    const job: ScraperJob = {
        id,
        sourceUrl,
        status: 'pending',
        retries: 0,
        maxRetries: 3,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    jobs[id] = job;
    
    addNotification(`Scraper job queued for ${sourceUrl}`, 'info', id);
    
    // Simulate async job processing
    setTimeout(() => processJob(id), 1000);
    return job;
}

async function processJob(id: string) {
    const job = jobs[id];
    if (!job) return;

    job.status = 'running';
    job.updatedAt = new Date().toISOString();

    try {
        // Run the actual scraper
        const results = await runScraperJob(job.sourceUrl);

        job.status = 'completed';
        job.updatedAt = new Date().toISOString();
        addNotification(`Scraper job completed successfully for ${job.sourceUrl}. Found: ${results[0]?.title || 'Unknown'}`, 'success', job.id);
    } catch (error) {
        job.error = error instanceof Error ? error.message : String(error);
        job.updatedAt = new Date().toISOString();
        
        console.error(`[Scraper Queue] Job ${id} failed:`, job.error);
        
        if (job.retries < job.maxRetries) {
            job.retries++;
            job.status = 'pending';
            addNotification(`Scraping failed for ${job.sourceUrl}: ${job.error}. Scheduling retry ${job.retries}/${job.maxRetries}...`, 'warning', job.id);
            console.log(`[Scraper Queue] Scheduling retry ${job.retries}/${job.maxRetries} for job ${id}`);
            
            // Retry after some time
            setTimeout(() => {
                job.updatedAt = new Date().toISOString();
                processJob(id);
            }, 5000);
        } else {
            job.status = 'failed';
            console.error(`[Scraper Queue] Job ${id} permanently failed after ${job.maxRetries} retries.`);
            addNotification(`Scraper job permanently failed for ${job.sourceUrl} after ${job.maxRetries} retries. Manual intervention required. Error: ${job.error}`, 'error', job.id);
        }
    }
}

// Generate some mock jobs on boot
createJob('https://example-veterinary-pharmacy.com/update');
createJob('https://global-animal-health.org/recent');
