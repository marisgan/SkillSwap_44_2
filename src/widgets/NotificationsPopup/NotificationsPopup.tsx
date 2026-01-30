import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate } from 'react-router-dom';
import styles from './NotificationsPopup.module.scss';
import { useAppDispatch, useAppSelector } from '../../app/providers/store';
import { selectCurrentUser } from '../../entities/user/model/selectors';
import { selectAllUsers } from '../../entities/user/model';
import {
  clearReadForUser,
  hydrateNotifications,
  markAllReadForUser,
  markRead,
  selectNotificationsByUser,
} from '../../features/notifications';
import NotificationCenter from '../../shared/ui/notification/NotificationCenter';
import type { IconName } from '../../shared/ui/icons';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
};

type Pos = { top: number; left: number };

const GAP = 8;
const VIEWPORT_PAD = 16;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

const NotificationsPopup: React.FC<Props> = ({ isOpen, onClose, anchorRect }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const currentUser = useAppSelector(selectCurrentUser);
  const users = useAppSelector(selectAllUsers);

  const popupRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<Pos>({ top: 110, left: 16 });

  useEffect(() => {
    if (!isOpen) return;
    dispatch(hydrateNotifications());
  }, [dispatch, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onEsc);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const list = useAppSelector(
    currentUser?.id ? selectNotificationsByUser(currentUser.id) : () => []
  );

  const { unread, read } = useMemo(() => {
    const unreadLocal = list.filter((n) => !n.isRead);
    const readLocal = list.filter((n) => n.isRead);
    return { unread: unreadLocal, read: readLocal };
  }, [list]);

  const getUserName = (id: number) => users.find((u) => u.id === id)?.name ?? `User#${id}`;

  const iconFor = (type: string): IconName => {
    switch (type) {
      case 'exchange_accepted':
      case 'exchange_done':
        return 'checkboxDone';
      case 'exchange_rejected':
      case 'exchange_canceled':
        return 'checkboxRemove';
      case 'exchange_proposed':
      case 'exchange_in_progress':
      default:
        return 'messageText';
    }
  };

  const textFor = (n: (typeof list)[number]) => {
    const actorName = getUserName(n.actorUserId);

    switch (n.type) {
      case 'exchange_proposed':
        return `${actorName} предлагает вам обмен`;
      case 'exchange_accepted':
        return `${actorName} принял ваш обмен`;
      case 'exchange_rejected':
        return `${actorName} отклонил ваш обмен`;
      case 'exchange_in_progress':
        return `${actorName} начал обмен`;
      case 'exchange_done':
        return `${actorName} завершил обмен`;
      case 'exchange_canceled':
        return `${actorName} отменил заявку`;
      default:
        return actorName;
    }
  };

  const onGoTo = (id: string) => {
    dispatch(markRead({ id }));
    onClose();
    navigate('/profile/requests');
  };

  const onReadAll = () => {
    if (!currentUser) return;
    dispatch(markAllReadForUser({ userId: currentUser.id }));
  };

  const onClearRead = () => {
    if (!currentUser) return;
    dispatch(clearReadForUser({ userId: currentUser.id }));
  };

  useLayoutEffect(() => {
    if (!isOpen || !anchorRect) return;

    const raf = requestAnimationFrame(() => {
      const el = popupRef.current;
      if (!el) return;

      const popupW = el.offsetWidth || 720;
      const popupH = el.offsetHeight || 400;

      let left = Math.round(anchorRect.right + GAP);
      let top = Math.round(anchorRect.bottom + GAP);

      if (left + popupW + VIEWPORT_PAD > window.innerWidth) {
        left = Math.round(anchorRect.left - popupW - GAP);
      }

      if (top + popupH + VIEWPORT_PAD > window.innerHeight) {
        top = Math.round(anchorRect.top - popupH - GAP);
      }

      const maxLeft = window.innerWidth - popupW - VIEWPORT_PAD;
      const maxTop = window.innerHeight - popupH - VIEWPORT_PAD;

      setPos({
        left: clamp(left, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxLeft)),
        top: clamp(top, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxTop)),
      });
    });

    return () => cancelAnimationFrame(raf);
  }, [isOpen, anchorRect, unread.length, read.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onResize = () => setPos((p) => ({ ...p }));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isOpen]);

  if (!isOpen) return null;

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return null;

  const unreadUi = unread.map((n) => ({
    id: n.id,
    icon: iconFor(n.type),
    text: textFor(n),
    onGoTo: () => onGoTo(n.id),
  }));

  const readUi = read.map((n) => ({
    id: n.id,
    icon: iconFor(n.type),
    text: textFor(n),
    onGoTo: () => onGoTo(n.id),
  }));

  return ReactDOM.createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div
        ref={popupRef}
        className={styles.popup}
        style={{ top: pos.top, left: pos.left }}
        onClick={(e) => e.stopPropagation()}
        role='dialog'
        aria-modal='true'
      >
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Новые уведомления</h2>
          <button
            type='button'
            className={styles.sectionAction}
            onClick={onReadAll}
            disabled={!currentUser || unreadUi.length === 0}
          >
            Прочитать все
          </button>
        </div>

        {unreadUi.length === 0 ? (
          <div className={styles.empty}>Нет новых уведомлений</div>
        ) : (
          <NotificationCenter
            notifications={unreadUi}
            dismissible={false}
            className={styles.centerInPopup}
            itemClassName={styles.itemInPopup}
          />
        )}

        <div className={styles.divider} />

        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitleSmall}>Просмотренные</h3>
          <button
            type='button'
            className={styles.sectionAction}
            onClick={onClearRead}
            disabled={!currentUser || readUi.length === 0}
          >
            Очистить
          </button>
        </div>

        {readUi.length === 0 ? (
          <div className={styles.empty}>Пока нет просмотренных</div>
        ) : (
          <NotificationCenter
            notifications={readUi}
            dismissible={false}
            className={styles.centerInPopup}
            itemClassName={`${styles.itemInPopup} ${styles.itemRead}`}
          />
        )}
      </div>
    </div>,
    modalRoot
  );
};

export default NotificationsPopup;
