import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { ProfilePageUI } from './ProfilePage/ProfilePageUI';
import { getUsers } from '../api';
import type { User } from '../api/types';

import { useAppDispatch, useAppSelector } from '../app/providers/store';
import { logout, selectCurrentUserId } from '../features/auth';

const headerOnSearchChange = () => {};
const headerOnCompactActionClick = () => {};

const ProfilePage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const currentUserId = useAppSelector(selectCurrentUserId);

  const [userData, setUserData] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headerOnLogout = useCallback(() => {
    dispatch(logout());
    navigate('/');
  }, [dispatch, navigate]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const users = await getUsers();

      if (!users || users.length === 0) {
        setError('Пользователи не найдены');
        return;
      }

      if (!currentUserId) {
        setError('Не найден текущий пользователь (currentUserId)');
        return;
      }

      const me = users.find((u) => u.id === currentUserId);

      if (!me) {
        setError('Пользователь не найден');
        return;
      }

      setUserData(me);
    } catch (e) {
      console.error('Failed to fetch users', e);
      setError('Не удалось загрузить данные профиля');
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <ProfilePageUI
      headerOnSearchChange={headerOnSearchChange}
      headerOnCompactActionClick={headerOnCompactActionClick}
      headerOnLogout={headerOnLogout}
      userData={userData}
      isLoading={isLoading}
      error={error}
    />
  );
};

export default ProfilePage;
