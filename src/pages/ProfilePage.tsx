import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ProfilePageUI } from './ProfilePage/ProfilePageUI';
import type { User } from '../api/types';

import { useAppDispatch, useAppSelector } from '../app/providers/store';
import { useGlobalSearch } from '../shared/lib/hooks/useGlobalSearch';
import {
  logout,
  selectAuthChecked,
  selectCurrentUserId,
  selectIsAuthenticated,
} from '../features/auth';
import { getUsersThunk } from '../entities/user/model';
import { selectAllUsers, selectUsersLoading } from '../entities/user/model/selectors';

const headerOnCompactActionClick = () => {};

const ProfilePage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { handleSearchChange } = useGlobalSearch();

  const authChecked = useAppSelector(selectAuthChecked);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const currentUserId = useAppSelector(selectCurrentUserId);

  const users = useAppSelector(selectAllUsers);
  const usersLoading = useAppSelector(selectUsersLoading);

  const [userData, setUserData] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  const headerOnLogout = useCallback(() => {
    dispatch(logout());
    navigate('/');
  }, [dispatch, navigate]);

  useEffect(() => {
    if (!authChecked) return;
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [authChecked, isAuthenticated, navigate]);

  useEffect(() => {
    if (users.length === 0 && !usersLoading) {
      dispatch(getUsersThunk());
    }
  }, [dispatch, users.length, usersLoading]);

  const me = useMemo(() => {
    if (!currentUserId) return null;
    return users.find((u) => u.id === currentUserId) ?? null;
  }, [users, currentUserId]);

  // Используем useMemo для вычисления состояния вместо setState в эффекте
  const computedUserData = useMemo(() => {
    if (!currentUserId || usersLoading) {
      return { userData: null, error: null };
    }

    if (!me) {
      return { userData: null, error: 'Пользователь не найден' };
    }

    return { userData: me, error: null };
  }, [currentUserId, me, usersLoading]);

  // Инициализируем состояние один раз при монтировании
  useEffect(() => {
    setUserData(computedUserData.userData);
    setError(computedUserData.error);
  }, [computedUserData]);

  return (
    <ProfilePageUI
      headerOnSearchChange={handleSearchChange}
      headerOnCompactActionClick={headerOnCompactActionClick}
      headerOnLogout={headerOnLogout}
      userData={userData}
      isLoading={usersLoading}
      error={error}
    />
  );
};

export default ProfilePage;
