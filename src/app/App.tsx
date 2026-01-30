import { Provider } from 'react-redux';
import { useEffect, useRef } from 'react';
import AppRouter from './AppRouter';
import store, { useAppDispatch, useAppSelector } from './providers/store';
import { fetchCategories } from '../entities/category/model';
import { getUsersThunk } from '../entities/user/model';
import { hydrateAuthFromStorage } from '../features/auth';
import { fetchSubcategories } from '../entities/subcategory/model';
import { fetchSkills } from '../entities/skills/model';
import { fetchCities } from '../entities/city/model';
import { hydrateRequests } from '../features/requests';
import { hydrateNotifications } from '../features/notifications';

const AppContent = () => {
  const didInit = useRef(false);
  const dispatch = useAppDispatch();

  const usersCount = useAppSelector((s) => s.users.users.length);

  useEffect(() => {
    // 1. Сначала загружаем аутентификацию
    dispatch(hydrateAuthFromStorage());

    // 2. Затем загружаем остальные данные, но только один раз
    if (didInit.current) return;
    didInit.current = true;
    if (usersCount > 0) return;

    Promise.all([
      dispatch(fetchSkills()).unwrap(),
      dispatch(fetchCategories()).unwrap(),
      dispatch(fetchSubcategories()).unwrap(),
      dispatch(fetchCities()).unwrap(),
    ])
      .then(() => dispatch(getUsersThunk()).unwrap())
      .then(() => {
        dispatch(hydrateAuthFromStorage());

        // ВАЖНО: подтягиваем заявки и уведомления из localStorage
        dispatch(hydrateRequests());
        dispatch(hydrateNotifications());
      })
      .catch((e) => {
        console.error('Ошибка инициализации приложения', e);
      });
  }, [dispatch, usersCount]);

  return <AppRouter />;
};

const App = () => (
  <Provider store={store}>
    <AppContent />
  </Provider>
);

export default App;
