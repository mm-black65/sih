const API_BASE_URL = 'http://localhost:8000';

export interface VideoInfo {
  name: string;
  path: string;
  size_mb: number;
  type: 'analyzed' | 'thermal';
}

export async function fetchVideos(): Promise<VideoInfo[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/videos`);
    const data = await response.json();
    return data.videos || [];
  } catch (error) {
    console.error('Failed to fetch videos:', error);
    return [];
  }
}

export async function fetchLatestTelemetry(): Promise<any> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/telemetry/latest`);
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch telemetry:', error);
    return null;
  }
}

export async function fetchEvents(): Promise<any> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/events`);
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch events:', error);
    return { events: [] };
  }
}

export function getVideoUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}