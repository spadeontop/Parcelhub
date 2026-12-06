import { useAuthSession } from '../context/AuthSessionContext';
import { useNavigationUi } from '../context/NavigationAndUiContext';
import { useToast } from '../context/ToastContext';

export function useAddOrder() {
  const { customer } = useAuthSession();
  const { navigateTo } = useNavigationUi();
  const { showToast } = useToast();
  const isBlacklisted = Boolean(customer?.blacklisted);

  function openAddOrder() {
    if (isBlacklisted) {
      showToast(
        customer?.blacklistReason ||
          'Your account is currently suspended from creating new orders.'
      );
      return;
    }
    navigateTo('create_order');
  }

  return { openAddOrder, isBlacklisted };
}
