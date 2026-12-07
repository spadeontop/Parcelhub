import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useMemo,
  useEffect,
  ReactNode,
} from 'react';
import { Animated, BackHandler } from 'react-native';
import { TransactionFilter } from '../types/api';
import { ExitToast } from '../components/common/ExitToast';
import { closeHelpSheet } from '../components/modals/helpSheetStore';

export type ScreenId =
  | 'register'
  | 'login'
  | 'forgot_password'
  | 'mpin_create'
  | 'mpin_login'
  | 'mpin_recovery'
  | 'home'
  | 'create_order'
  | 'payment_verification'
  | 'qr_screen'
  | 'order_details'
  | 'transactions'
  | 'notifications'
  | 'profile'
  | 'faq';

export type NavigationStackEntry = {
  readonly screen: ScreenId;
  readonly orderId?: string | null;
  readonly ticketCode?: string | null;
  readonly filter?: TransactionFilter;
};

const TOP_LEVEL_SCREENS: readonly ScreenId[] = [
  'home',
  'transactions',
  'notifications',
  'profile',
];

export type NavigationAndUiContextType = {
  readonly activeScreen: ScreenId;
  readonly previousScreen: ScreenId | null;
  readonly setActiveScreen: (screen: ScreenId) => void;
  readonly navigateTo: (
    screen: ScreenId,
    params?: {
      orderId?: string | null;
      ticketCode?: string | null;
      filter?: TransactionFilter;
    }
  ) => void;
  readonly replaceScreen: (
    screen: ScreenId,
    params?: {
      orderId?: string | null;
      ticketCode?: string | null;
      filter?: TransactionFilter;
      pruneScreens?: readonly ScreenId[];
    }
  ) => void;
  readonly goBack: () => void;
  readonly resetNavigationTo: (screen: ScreenId) => void;
  readonly resetNavigationState: () => void;
  readonly transactionFilter: TransactionFilter;
  readonly setTransactionFilter: (filter: TransactionFilter) => void;
  readonly selectedOrderId: string | null;
  readonly setSelectedOrderId: (id: string | null) => void;
  readonly selectedOrderTicketCode: string | null;
  readonly setSelectedOrderTicketCode: (code: string | null) => void;
  readonly selectedOrderIsPrepaid: boolean;
  readonly setSelectedOrderIsPrepaid: (isPrepaid: boolean) => void;
  readonly isPodModalOpen: boolean;
  readonly openPodModal: () => void;
  readonly closePodModal: () => void;
};

const NavigationAndUiContext = createContext<NavigationAndUiContextType | undefined>(undefined);

/**
 * Provides screen routing stack, active order selection, transaction filter, and global Proof-of-Delivery modal state.
 */
export const NavigationAndUiProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('login');
  const [navigationHistory, setNavigationHistory] = useState<readonly NavigationStackEntry[]>([]);
  const navigationHistoryRef = useRef<readonly NavigationStackEntry[]>(navigationHistory);
  navigationHistoryRef.current = navigationHistory;

  const [transactionFilter, setTransactionFilter] = useState<TransactionFilter>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrderTicketCode, setSelectedOrderTicketCode] = useState<string | null>(null);
  const [selectedOrderIsPrepaid, setSelectedOrderIsPrepaid] = useState<boolean>(false);
  const [isPodModalOpen, setIsPodModalOpen] = useState<boolean>(false);

  const activeScreenRef = useRef<ScreenId>(activeScreen);
  activeScreenRef.current = activeScreen;

  const [showExitPrompt, setShowExitPrompt] = useState<boolean>(false);
  const [exitPromptOpacity] = useState(() => new Animated.Value(0));

  const selectedOrderIdRef = useRef<string | null>(selectedOrderId);
  selectedOrderIdRef.current = selectedOrderId;

  const selectedOrderTicketCodeRef = useRef<string | null>(selectedOrderTicketCode);
  selectedOrderTicketCodeRef.current = selectedOrderTicketCode;

  const transactionFilterRef = useRef<TransactionFilter>(transactionFilter);
  transactionFilterRef.current = transactionFilter;

  const navigateTo = useCallback(
    (
      screen: ScreenId,
      params?: {
        orderId?: string | null;
        ticketCode?: string | null;
        filter?: TransactionFilter;
      }
    ) => {
      const currentScreen = activeScreenRef.current;
      const currentOrderId = selectedOrderIdRef.current;
      const currentTicketCode = selectedOrderTicketCodeRef.current;
      const currentFilter = transactionFilterRef.current;

      if (screen === currentScreen) {
        if (params?.orderId !== undefined) {
          setSelectedOrderId(params.orderId);
          setSelectedOrderIsPrepaid(false);
        }
        if (params?.ticketCode !== undefined) {
          setSelectedOrderTicketCode(params.ticketCode);
        }
        if (params?.filter !== undefined) {
          setTransactionFilter(params.filter);
        }
        return;
      }

      if (TOP_LEVEL_SCREENS.includes(screen)) {
        setNavigationHistory([]);
        setSelectedOrderIsPrepaid(false);
      } else {
        setNavigationHistory((prev) => [
          ...prev,
          {
            screen: currentScreen,
            orderId: currentOrderId,
            ticketCode: currentTicketCode,
            filter: currentFilter,
          },
        ]);
      }

      setActiveScreen(screen);
      if (params?.orderId !== undefined) {
        setSelectedOrderId(params.orderId);
        setSelectedOrderIsPrepaid(false);
      }
      if (params?.ticketCode !== undefined) {
        setSelectedOrderTicketCode(params.ticketCode);
      }
      if (params?.filter !== undefined) {
        setTransactionFilter(params.filter);
      }
    },
    []
  );

  const replaceScreen = useCallback(
    (
      screen: ScreenId,
      params?: {
        orderId?: string | null;
        ticketCode?: string | null;
        filter?: TransactionFilter;
        pruneScreens?: readonly ScreenId[];
      }
    ) => {
      if (TOP_LEVEL_SCREENS.includes(screen)) {
        setNavigationHistory([]);
        setSelectedOrderIsPrepaid(false);
      } else if (params?.pruneScreens && params.pruneScreens.length > 0) {
        const pruneSet = new Set(params.pruneScreens);
        setNavigationHistory((prev) => prev.filter((entry) => !pruneSet.has(entry.screen)));
      }

      setActiveScreen(screen);
      if (params?.orderId !== undefined) {
        setSelectedOrderId(params.orderId);
        setSelectedOrderIsPrepaid(false);
      }
      if (params?.ticketCode !== undefined) {
        setSelectedOrderTicketCode(params.ticketCode);
      }
      if (params?.filter !== undefined) {
        setTransactionFilter(params.filter);
      }
    },
    []
  );

  const goBack = useCallback(() => {
    const history = navigationHistoryRef.current;
    if (history.length === 0) {
      setActiveScreen('home');
      setSelectedOrderId(null);
      setSelectedOrderTicketCode(null);
      return;
    }

    const nextHistory = [...history];
    const target = nextHistory.pop()!;

    setNavigationHistory(nextHistory);
    setActiveScreen(target.screen);
    if (target.orderId !== undefined) {
      setSelectedOrderId(target.orderId);
    }
    if (target.ticketCode !== undefined) {
      setSelectedOrderTicketCode(target.ticketCode);
    }
    if (target.filter !== undefined) {
      setTransactionFilter(target.filter);
    }
  }, []);

  const resetNavigationTo = useCallback((screen: ScreenId) => {
    setNavigationHistory([]);
    setActiveScreen(screen);
  }, []);

  useEffect(() => {
    const canExit =
      activeScreen === 'home' || activeScreen === 'login' || activeScreen === 'mpin_login';
    if (!canExit && !TOP_LEVEL_SCREENS.includes(activeScreen)) return;

    let lastBackPress = 0;
    let exitPromptTimer: ReturnType<typeof setTimeout> | null = null;
    const clearExitPrompt = () => {
      lastBackPress = 0;
      if (exitPromptTimer) {
        clearTimeout(exitPromptTimer);
        exitPromptTimer = null;
      }
      Animated.timing(exitPromptOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setShowExitPrompt(false);
        }
      });
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canExit) {
        resetNavigationTo('home');
        return true;
      }

      const now = Date.now();
      if (exitPromptTimer && now - lastBackPress <= 2000) {
        clearExitPrompt();
        BackHandler.exitApp();
        return true;
      }
      lastBackPress = now;
      setShowExitPrompt(true);
      Animated.timing(exitPromptOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
      if (exitPromptTimer) clearTimeout(exitPromptTimer);
      exitPromptTimer = setTimeout(clearExitPrompt, 2000);
      return true;
    });

    return () => {
      subscription.remove();
      if (exitPromptTimer) clearExitPrompt();
    };
  }, [activeScreen, exitPromptOpacity, resetNavigationTo]);

  const resetNavigationState = useCallback(() => {
    setSelectedOrderId(null);
    setSelectedOrderTicketCode(null);
    setSelectedOrderIsPrepaid(false);
    setNavigationHistory([]);
    setTransactionFilter('ALL');
    setIsPodModalOpen(false);
    closeHelpSheet();
    setActiveScreen('login');
  }, []);

  const openPodModal = useCallback(() => setIsPodModalOpen(true), []);
  const closePodModal = useCallback(() => setIsPodModalOpen(false), []);

  const previousScreen: ScreenId | null =
    navigationHistory.length > 0
      ? navigationHistory[navigationHistory.length - 1].screen
      : null;

  const value = useMemo<NavigationAndUiContextType>(
    () => ({
      activeScreen,
      previousScreen,
      setActiveScreen,
      navigateTo,
      replaceScreen,
      goBack,
      resetNavigationTo,
      resetNavigationState,
      transactionFilter,
      setTransactionFilter,
      selectedOrderId,
      setSelectedOrderId,
      selectedOrderTicketCode,
      setSelectedOrderTicketCode,
      selectedOrderIsPrepaid,
      setSelectedOrderIsPrepaid,
      isPodModalOpen,
      openPodModal,
      closePodModal,
    }),
    [
      activeScreen,
      previousScreen,
      navigateTo,
      replaceScreen,
      goBack,
      resetNavigationTo,
      resetNavigationState,
      transactionFilter,
      selectedOrderId,
      selectedOrderTicketCode,
      selectedOrderIsPrepaid,
      isPodModalOpen,
      openPodModal,
      closePodModal,
    ]
  );

  return (
    <NavigationAndUiContext.Provider value={value}>
      {children}
      <ExitToast visible={showExitPrompt} opacity={exitPromptOpacity} />
    </NavigationAndUiContext.Provider>
  );
};

export const useNavigationUi = (): NavigationAndUiContextType => {
  const context = useContext(NavigationAndUiContext);
  if (!context) {
    throw new Error('useNavigationUi must be used within a NavigationAndUiProvider');
  }
  return context;
};
