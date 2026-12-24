import { apiClient } from './client';
import { BootstrapResponse, HealthResponse } from '../types/models';

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health');
  return data;
}

export async function fetchBootstrap(): Promise<BootstrapResponse['data']> {
  const { data } = await apiClient.get<BootstrapResponse>('/bootstrap');
  return data.data;
}
