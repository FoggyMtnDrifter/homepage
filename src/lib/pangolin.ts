import fs from 'fs';
import path from 'path';

export interface PangolinLabel {
  labelId: number;
  name: string;
  color: string;
}

export interface PangolinResource {
  resourceId: number;
  niceId: string;
  name: string;
  fullDomain: string | null;
  ssl: boolean;
  enabled: boolean;
  health: string | null;
  mode: string | null;
  labels?: PangolinLabel[];
  customIcon?: string | null;
}

export interface CategoryGroup {
  name: string;
  color: string;
  resources: PangolinResource[];
}

// Environment variables configuration
const getEnv = (key: string): string | undefined => {
  return import.meta.env[key] || process.env[key];
};

const API_KEY = getEnv('PANGOLIN_API_KEY');
const ORG_ID = getEnv('PANGOLIN_ORG_ID');
const API_URL = getEnv('PANGOLIN_API_URL') || 'https://pangolin.foggymtndrifter.com';

// Comprehensive mock data for local testing and fallback
const MOCK_RESOURCES: PangolinResource[] = [
  {
    resourceId: 1,
    niceId: "plex",
    name: "Plex Media Server",
    fullDomain: "plex.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 101, name: "Media & Entertainment", color: "#e11d48" }]
  },
  {
    resourceId: 2,
    niceId: "sonarr",
    name: "Sonarr",
    fullDomain: "sonarr.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 101, name: "Media & Entertainment", color: "#e11d48" }]
  },
  {
    resourceId: 3,
    niceId: "radarr",
    name: "Radarr",
    fullDomain: "radarr.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 101, name: "Media & Entertainment", color: "#e11d48" }]
  },
  {
    resourceId: 4,
    niceId: "home-assistant",
    name: "Home Assistant",
    fullDomain: "hass.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 102, name: "Home Automation", color: "#f97316" }]
  },
  {
    resourceId: 5,
    niceId: "node-red",
    name: "Node-RED",
    fullDomain: "nodered.homelab.local",
    ssl: false,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 102, name: "Home Automation", color: "#f97316" }]
  },
  {
    resourceId: 6,
    niceId: "pi-hole",
    name: "Pi-hole",
    fullDomain: "pihole.homelab.local",
    ssl: false,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [
      { labelId: 103, name: "Network & Security", color: "#10b981" },
      { labelId: 104, name: "Administration", color: "#3b82f6" }
    ]
  },
  {
    resourceId: 7,
    niceId: "vaultwarden",
    name: "Vaultwarden",
    fullDomain: "vault.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 103, name: "Network & Security", color: "#10b981" }]
  },
  {
    resourceId: 8,
    niceId: "portainer",
    name: "Portainer",
    fullDomain: "portainer.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 104, name: "Administration", color: "#3b82f6" }]
  },
  {
    resourceId: 9,
    niceId: "proxmox",
    name: "Proxmox VE",
    fullDomain: "pve.homelab.local",
    ssl: true,
    enabled: true,
    health: "healthy",
    mode: "http",
    labels: [{ labelId: 104, name: "Administration", color: "#3b82f6" }]
  },
  {
    resourceId: 10,
    niceId: "unraid",
    name: "Unraid Server",
    fullDomain: "unraid.homelab.local",
    ssl: false,
    enabled: true,
    health: "unknown",
    mode: "http",
    labels: []
  }
];

export async function fetchPangolinResources(): Promise<PangolinResource[]> {
  // Load custom links from filesystem
  let customResources: PangolinResource[] = [];
  try {
    const filePath = path.join(process.cwd(), 'src/data/custom_links.json');
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const customLinks = JSON.parse(content);
      if (Array.isArray(customLinks)) {
        customResources = customLinks.map((link: any, idx: number) => ({
          resourceId: 9000 + idx,
          niceId: `custom-${link.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          name: link.name,
          fullDomain: link.url.replace(/^https?:\/\//, ''),
          ssl: link.url.startsWith('https://'),
          enabled: true,
          health: 'healthy',
          mode: 'http',
          customIcon: link.icon || null,
          labels: [{
            labelId: 9000 + idx,
            name: link.category || 'Uncategorized',
            color: link.categoryColor || '#6b7280'
          }]
        }));
        console.log(`Successfully parsed ${customResources.length} custom links from ${filePath}`);
      }
    }
  } catch (err) {
    console.error("Failed to load custom links:", err);
  }

  // If API credentials are not set, return merged custom and mock data
  if (!API_KEY || !ORG_ID) {
    console.warn("Pangolin API Credentials not fully configured. Using mock data merged with custom links.");
    return [...customResources, ...MOCK_RESOURCES];
  }

  const baseUrlClean = API_URL.replace(/\/$/, '');
  
  // The official Integration API base is /v1/, but some setups route /api/v1/ 
  const endpoints = [
    `${baseUrlClean}/v1/org/${ORG_ID}/resources`,
    `${baseUrlClean}/api/v1/org/${ORG_ID}/resources`
  ];

  let lastErrorMsg = "";

  for (const endpoint of endpoints) {
    try {
      console.log(`Attempting to fetch resources from: ${endpoint}`);
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data && Array.isArray(json.data.resources)) {
          const apiResources = json.data.resources as PangolinResource[];
          return [...customResources, ...apiResources];
        }
      }

      if (res.status === 401) {
        console.warn("\n=================================================================================");
        console.warn(`⚠️ Pangolin API returned 401 Unauthorized at ${endpoint}`);
        console.warn("This usually means one of the following:");
        console.warn("1. Port Mismatch: You are targeting the default Web UI port instead of the");
        console.warn("   Integration API port (typically 3003).");
        console.warn("   -> Action: Try setting PANGOLIN_API_URL to: https://pangolin.foggymtndrifter.com:3003");
        console.warn("2. Scoped Permissions: Your API Key does not have the 'listResources' action enabled.");
        console.warn("   -> Action: Edit your API key in the Pangolin Admin Panel and enable 'listResources'.");
        console.warn("=================================================================================\n");
      }

      lastErrorMsg = `Status ${res.status}: ${res.statusText}`;
    } catch (err: any) {
      lastErrorMsg = err.message || String(err);
    }
  }

  console.error(`Pangolin API request failed: ${lastErrorMsg}. Falling back to mock data merged with custom links.`);
  return [...customResources, ...MOCK_RESOURCES];
}

export function groupResourcesByLabel(resources: PangolinResource[]): CategoryGroup[] {
  const groupsMap = new Map<string, { color: string; resources: PangolinResource[] }>();
  const uncategorized: PangolinResource[] = [];

  for (const resource of resources) {
    // Skip disabled resources
    if (resource.enabled === false) continue;

    if (!resource.labels || resource.labels.length === 0) {
      uncategorized.push(resource);
      continue;
    }

    // Resource can belong to multiple categories (duplicate across categories for convenience)
    for (const label of resource.labels) {
      const existing = groupsMap.get(label.name);
      if (existing) {
        existing.resources.push(resource);
      } else {
        groupsMap.set(label.name, {
          color: label.color,
          resources: [resource]
        });
      }
    }
  }

  const categoryGroups: CategoryGroup[] = [];

  // Add categorized groups
  for (const [name, data] of groupsMap.entries()) {
    categoryGroups.push({
      name,
      color: data.color,
      resources: data.resources
    });
  }

  // Sort groups alphabetically by name
  categoryGroups.sort((a, b) => a.name.localeCompare(b.name));

  // Add uncategorized at the end if there are any
  if (uncategorized.length > 0) {
    categoryGroups.push({
      name: "Uncategorized",
      color: "#6b7280", // neutral grey color
      resources: uncategorized
    });
  }

  return categoryGroups;
}
