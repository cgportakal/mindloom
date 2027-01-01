import { AppSkeleton } from '../../../components/app-skeleton';
import { getLoadingMessages } from '../../../lib/loading-messages';

export default async function Loading() {
  const messages = await getLoadingMessages();
  return <AppSkeleton variant="detail" label={messages.loadingLabel} />;
}
