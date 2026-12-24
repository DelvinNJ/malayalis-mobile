import { apiClient } from './client';
import {
  AboutPageData,
  CmsPageData,
  ContactEnquiryPayload,
  CustomerUser,
  NewsletterSubscribeResponse,
  SupportContact,
} from '../types/models';

export async function fetchAboutUs(): Promise<AboutPageData> {
  const { data } = await apiClient.get<{ data: AboutPageData }>('/about-us');
  return data.data;
}

export async function fetchContactUs(): Promise<SupportContact> {
  const { data } = await apiClient.get<{ data: SupportContact }>('/contact-us');
  return data.data;
}

export async function submitContactEnquiry(
  payload: ContactEnquiryPayload
): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>(
    '/contact-us',
    payload
  );
  return data;
}

export async function subscribeNewsletter(
  email: string
): Promise<NewsletterSubscribeResponse> {
  const { data } = await apiClient.post<NewsletterSubscribeResponse>(
    '/newsletter/subscribe',
    { email }
  );
  return data;
}

export async function fetchCmsPage(
  slug: 'terms-and-conditions' | 'privacy-policy'
): Promise<CmsPageData> {
  const { data } = await apiClient.get<{ data: CmsPageData }>(
    `/cms/${encodeURIComponent(slug)}`
  );
  return data.data;
}

export async function updateCustomerProfile(payload: {
  name: string;
  phone?: string | null;
  promo_emails_enabled?: boolean;
}): Promise<{ message: string; data: CustomerUser }> {
  const { data } = await apiClient.patch<{ message: string; data: CustomerUser }>(
    '/profile',
    payload
  );
  return data;
}

export async function deleteCustomerAccount(): Promise<{ message: string }> {
  const { data } = await apiClient.delete<{ message: string }>(
    '/profile/account'
  );
  return data;
}
