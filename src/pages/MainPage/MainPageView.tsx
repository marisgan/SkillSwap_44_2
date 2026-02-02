import type React from 'react';
import { Header } from '../../widgets/Header';
import Footer from '../../widgets/Footer';
import FiltersPanel from '../../widgets/FiltersPanel';
import UsersList from '../../widgets/UsersList';
import styles from './MainPageView.module.scss';
import type { User } from '../../api/types';
import type { FiltersValue } from './types';
import { useNavigate } from 'react-router-dom';

export type UserCardProps = {
  isLiked?: boolean;
  likesCount?: number;
  onLikeClick?: () => void;
  onDetailClick?: () => void;
};

interface MainPageViewProps {
  // для CardsList
  popularUsers: (User & UserCardProps)[];
  newUsers: (User & UserCardProps)[];
  recommendedUsers: (User & UserCardProps)[];

  //для Header
  isAuth?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;

  // состояния страницы
  isLoading?: boolean;
  error?: string;

  isMatchMode: boolean;
  matchUsers: (User & UserCardProps)[];

  filters: FiltersValue;
  onFiltersChange: (v: FiltersValue) => void;

  onLikeClick?: (userId: number) => void;

  //для пагинации
  containerRef: React.RefObject<HTMLDivElement | null>;
  loadMoreRef: React.RefObject<HTMLDivElement | null>;
}

export const MainPageView: React.FC<MainPageViewProps> = ({
  popularUsers = [],
  newUsers = [],
  recommendedUsers = [],

  isAuth = false,
  searchValue = '',
  onSearchChange,

  isLoading = false,
  error,

  // ✅ обязательно добавить
  isMatchMode,
  matchUsers,
  filters,
  onFiltersChange,
  onLikeClick,
  containerRef,
  loadMoreRef,
}) => {
  const navigate = useNavigate();
  const handleUserClick = (userId: number) => {
    console.log('Переход к пользователю:', userId);

    navigate(`/skill/${userId}`);
  };
  return (
    <div className={styles.page}>
      <Header isAuth={isAuth} searchValue={searchValue} onSearchChange={onSearchChange} />
      <div className={styles.mainContainer} ref={containerRef}>
        <aside className={styles.sidebar}>
          <FiltersPanel value={filters} onChange={onFiltersChange} />
        </aside>

        <div className={styles.usersListContainer}>
          {/* можно показать loader/error здесь */}
          {isLoading && <div>Загрузка...</div>}
          {error && <div>{error}</div>}

          {isMatchMode ? (
            <div className={styles.usersList}>
              <UsersList
                title='Подходящие предложения'
                mode='all'
                users={matchUsers}
                onLikeClick={onLikeClick}
                onUserClick={handleUserClick}
              />
            </div>
          ) : (
            <>
              <div className={styles.usersList}>
                <UsersList
                  title='Популярное'
                  mode='popular'
                  users={popularUsers}
                  onLikeClick={onLikeClick}
                  onUserClick={handleUserClick}
                />
              </div>

              <div className={styles.usersList}>
                <UsersList
                  title='Новое'
                  mode='created'
                  users={newUsers}
                  onLikeClick={onLikeClick}
                  onUserClick={handleUserClick}
                />
              </div>

              <div className={styles.usersList}>
                <UsersList
                  title='Рекомендуем'
                  mode='recommended'
                  users={recommendedUsers}
                  onLikeClick={onLikeClick}
                  onUserClick={handleUserClick}
                />
              </div>
              {/*<UsersList title='Точное совпадение' mode='likes' users={popularUsers} />*/}
              {/*<UsersList title='Новые идеи' mode='likes' users={popularUsers} />*/}
              {/*<UsersList title='Подходящие предложения' mode='likes' users={popularUsers} />*/}
            </>
          )}
          {/* sentinel для IntersectionObserver */}
          <div ref={loadMoreRef} style={{ height: 1 }} />
        </div>
      </div>

      <Footer />
    </div>
  );
};
