import { redirect } from 'next/navigation';
import { WHATSAPP_COMMUNITY_URL } from '@/lib/constants';

export default function CommunityPage() {
  redirect(WHATSAPP_COMMUNITY_URL);
  return null;
}