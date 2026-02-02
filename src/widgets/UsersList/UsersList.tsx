import { useEffect, useState, type JSX } from 'react';
import { CardSkill } from '../CardSkill/CardSkill';
import styles from './UsersList.module.scss';
import { Button } from '../../shared/ui/button/';
import { Icon } from '../../shared/ui/icons';
import type { User, Skill } from '../../api/types';
import { useAppSelector } from '../../app/providers/store';
import { selectCurrentUser } from '../../entities/user/model/selectors';

type Mode = 'all' | 'likes' | 'popular' | 'created' | 'recommended';

type CardUser = Omit<User, 'skillCanTeach' | 'subcategoriesWantToLearn'> & {
  skillCanTeach: Skill;
  subcategoriesWantToLearn: {
    id: number;
    name: string;
  }[];
  location: { id: number; name: string };
  isLiked?: boolean;
  likesCount?: number;
};

interface Props {
  title: string;
  mode: Mode;
  users: CardUser[];
  onUserClick?: (userId: number) => void;
  onLikeClick?: (userId: number) => void;
}

export default function UsersList({
  title,
  mode,
  users,
  onUserClick,
  onLikeClick,
}: Props): JSX.Element {
  const authUser = useAppSelector(selectCurrentUser);

  const config = {
    all: {
      actionLabel: 'Сначала новые',
      limit: 3,
      showButton: true,
    },
    likes: {
      actionLabel: undefined,
      limit: 4,
      showButton: false,
    },
    popular: {
      actionLabel: 'Смотреть все',
      limit: 3,
      showButton: true,
    },
    created: {
      actionLabel: 'Смотреть все',
      limit: 3,
      showButton: true,
    },
    recommended: {
      actionLabel: undefined,
      limit: 0,
      showButton: false,
    },
  } as const;

  const { actionLabel, limit } = config[mode];

  const [currentPosition, setCurrentPosition] = useState(0);

  const isMatchSection = title.trim().toLowerCase() === 'подходящие предложения';

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPosition(0);
    }, 0);

    return () => clearTimeout(timer);
  }, [mode, users.length]);

  const isCarouselMode = mode === 'likes' && !isMatchSection;

  const isRecommendedMode = mode === 'recommended';

  const getVisibleUsers = () => {
    if (isMatchSection) return users;

    if (isRecommendedMode) return users;

    if (!isCarouselMode || users.length <= limit) {
      return users.slice(0, limit);
    }

    const visible: CardUser[] = [];
    for (let i = 0; i < limit; i++) {
      const index = (currentPosition + i) % users.length;
      visible.push(users[index]);
    }
    return visible;
  };

  const visibleUsers = getVisibleUsers();

  const handleNext = () => {
    if (isCarouselMode && users.length > limit) {
      setCurrentPosition((prev) => (prev + 1) % users.length);
    }
  };

  const handlePrev = () => {
    if (isCarouselMode && users.length > limit) {
      setCurrentPosition((prev) => (prev - 1 + users.length) % users.length);
    }
  };

  const shouldShowNavigation = isCarouselMode && users.length > limit;
  const isFirstCardActive = currentPosition === 0;
  const isLastCardActive =
    (currentPosition + limit) % users.length === 0 || currentPosition + limit >= users.length;

  const handleActionClick = () => {
    console.log(`Action click: ${mode}`);
  };

  const isSortMode = mode === 'all';

  const showActionButton =
    !isMatchSection &&
    (mode === 'likes' || mode === 'created' || mode === 'all' || mode === 'popular');

  const handleCardClick = (userId: number) => {
    onUserClick?.(userId);
  };

  const handleLikeClick = (userId: number) => {
    onLikeClick?.(userId);
  };

  return (
    <section className={styles.section}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          {title}
          {isSortMode && `: ${visibleUsers.length}`}
        </h2>

        <div className={styles.actionsWrapper}>
          {showActionButton && actionLabel && (
            <div className={styles.actionWrapper}>
              <Button
                variant='tertiary'
                onClick={handleActionClick}
                hasIcon
                iconName={isSortMode ? 'sort' : 'chevronRight'}
                iconPosition={isSortMode ? 'left' : 'right'}
                className={styles.hideTextMobile}
              >
                {actionLabel}
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className={styles.cardsGrid}>
        {visibleUsers.map((user, index) => (
          <div key={user.id} className={styles.cardWrapper} style={{ position: 'relative' }}>
            <CardSkill
              user={user}
              variant='compact'
              isLiked={authUser?.likedUserIds?.includes(user.id) ?? false}
              likesCount={user.likesCount ?? user.liked}
              onDetailClick={() => handleCardClick(user.id)}
              onLikeClick={() => handleLikeClick(user.id)}
            />

            {shouldShowNavigation && index === 0 && !isFirstCardActive && (
              <button
                className={`${styles.navButton} ${styles.navButtonLeft}`}
                onClick={handlePrev}
                aria-label='Предыдущие карточки'
              >
                <Icon name='chevronRight' style={{ transform: 'rotate(180deg)' }} />
              </button>
            )}

            {shouldShowNavigation && index === limit - 1 && !isLastCardActive && (
              <button
                className={`${styles.navButton} ${styles.navButtonRight}`}
                onClick={handleNext}
                aria-label='Следующие карточки'
              >
                <Icon name='chevronRight' />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
