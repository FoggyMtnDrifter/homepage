// Pre-seeded map of common homelab applications to high-quality Simple Icons/MDI names
const POPULAR_HOMELAB_ICONS: Record<string, string> = {
  "plex": "simple-icons:plex",
  "plex media server": "simple-icons:plex",
  "sonarr": "simple-icons:sonarr",
  "radarr": "simple-icons:radarr",
  "prowlarr": "simple-icons:prowlarr",
  "home assistant": "simple-icons:homeassistant",
  "node-red": "simple-icons:nodered",
  "nodered": "simple-icons:nodered",
  "pi-hole": "simple-icons:pihole",
  "pihole": "simple-icons:pihole",
  "vaultwarden": "simple-icons:bitwarden",
  "bitwarden": "simple-icons:bitwarden",
  "portainer": "simple-icons:portainer",
  "proxmox": "simple-icons:proxmox",
  "proxmox ve": "simple-icons:proxmox",
  "unraid": "simple-icons:unraid",
  "overseerr": "simple-icons:overseerr",
  "tautulli": "simple-icons:tautulli",
  "qbittorrent": "simple-icons:qbittorrent",
  "transmission": "simple-icons:transmission",
  "sabnzbd": "simple-icons:sabnzbd",
  "adguard": "simple-icons:adguard",
  "adguard home": "simple-icons:adguard",
  "jellyfin": "simple-icons:jellyfin",
  "nextcloud": "simple-icons:nextcloud",
  "grafana": "simple-icons:grafana",
  "influxdb": "simple-icons:influxdb",
  "prometheus": "simple-icons:prometheus",
  "unifi": "simple-icons:ubiquiti",
  "homebridge": "simple-icons:homebridge",
  "heimdall": "simple-icons:heimdall",
  "nginx": "simple-icons:nginx",
  "traefik": "simple-icons:traefik",
  "cloudflare": "simple-icons:cloudflare",
  "github": "simple-icons:github",
  "gitlab": "simple-icons:gitlab",
  "docker": "simple-icons:docker",
  "synology": "simple-icons:synology",
  "truenas": "simple-icons:truenas",
  "truenas scale": "simple-icons:truenas",
  "uptime kuma": "simple-icons:uptimekuma",
  "uptime-kuma": "simple-icons:uptimekuma",
  "wireguard": "simple-icons:wireguard",
  "tailscale": "simple-icons:tailscale",
  "octoprint": "simple-icons:octoprint",
  "gitea": "simple-icons:gitea",
  "vscode": "simple-icons:visualstudiocode",
  "visual studio code": "simple-icons:visualstudiocode",
  "ha": "simple-icons:homeassistant",
  "hass": "simple-icons:homeassistant",
  "unifi controller": "simple-icons:ubiquiti"
};

// Simple build-time in-memory cache to prevent redundant API calls
const iconCache = new Map<string, string | null>();

/**
 * Dynamically resolves an application name into an Iconify icon prefix:name
 * (e.g. 'simple-icons:plex' or 'mdi:server').
 * Uses a local map first, then queries the Iconify Search API.
 * Returns null if no icon can be resolved.
 */
export async function resolveAppIcon(appName: string): Promise<string | null> {
  const normalized = appName.toLowerCase().trim();

  // 1. Check local pre-seeded map
  if (POPULAR_HOMELAB_ICONS[normalized]) {
    return POPULAR_HOMELAB_ICONS[normalized];
  }

  // 2. Check if a partial match exists in keys (e.g. "Plex Media Server" matches "plex")
  for (const key of Object.keys(POPULAR_HOMELAB_ICONS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return POPULAR_HOMELAB_ICONS[key];
    }
  }

  // 3. Check memory cache
  if (iconCache.has(normalized)) {
    return iconCache.get(normalized) || null;
  }

  // 4. Query public Iconify Search API
  const searchUrl = `https://api.iconify.design/search?query=${encodeURIComponent(normalized)}&limit=3`;
  
  try {
    const response = await fetch(searchUrl);
    if (!response.ok) {
      iconCache.set(normalized, null);
      return null;
    }

    const data = await response.json();
    if (data && Array.isArray(data.icons) && data.icons.length > 0) {
      // Find the first icon that looks suitable
      // Prefer simple-icons, mdi, ph, carbon, or lucide for nice UI consistency
      const preferredPrefixes = ['simple-icons', 'mdi', 'lucide', 'ph', 'carbon', 'tabler'];
      let chosenIcon = data.icons[0];

      for (const icon of data.icons) {
        const prefix = icon.split(':')[0];
        if (preferredPrefixes.includes(prefix)) {
          chosenIcon = icon;
          break;
        }
      }

      iconCache.set(normalized, chosenIcon);
      return chosenIcon;
    }
  } catch (err) {
    console.error(`Failed to fetch icon from Iconify API for '${appName}':`, err);
  }

  // Fallback cache to prevent hammering API
  iconCache.set(normalized, null);
  return null;
}
