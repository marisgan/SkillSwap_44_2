import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

import type { RootState } from '../../../app/providers/store';
import type { User, City, Skill, Subcategory, Category } from '../../../api/types';
import { getUsers } from '../../../api/';

const USERS_KEY = 'users';

const getStoredUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
};

const setStoredUsers = (users: User[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

// THUNK загружаем данные из файла и собирает полный объект пользователя
type UserDto = Omit<User, 'location' | 'skillCanTeach' | 'subcategoriesWantToLearn'> & {
  location: number; // cityId
  skillCanTeach: number; // skillId
  subcategoriesWantToLearn: number[]; // subcategoryIds
};

const UNKNOWN_CITY: City = { id: -1, name: 'Неизвестный город' };

const UNKNOWN_SKILL: Skill = {
  id: -1,
  subcategoryId: -1,
  name: 'Неизвестный навык',
  description: '',
};

const UNKNOWN_SUBCATEGORY: Subcategory = {
  id: -1,
  name: 'Неизвестная подкатегория',
  categoryId: -1,
};

export const getUsersThunk = createAsyncThunk<User[], void, { state: RootState }>(
  'users/fetchAll',
  async (_, { getState }) => {
    const state = getState();

    // Если справочники ещё не загружены — просто будут пустые массивы, и мы подставим UNKNOWN_*
    const skills = state.skills.skills ?? [];
    const subcategories = state.subcategory.subcategories ?? [];
    const cities = state.cities.cities ?? [];
    const categories = state.category.categories ?? [];

    const cityById = new Map<number, City>(cities.map((c) => [c.id, c]));
    const skillById = new Map<number, Skill>(skills.map((s) => [s.id, s]));
    const subById = new Map<number, Subcategory>(subcategories.map((s) => [s.id, s]));
    const categoryById = new Map<number, Category>(categories.map((c) => [c.id, c]));

    const raw = (await getUsers()) as unknown as UserDto[];

    const users: User[] = raw.map((u) => {
      const city = cityById.get(u.location) ?? UNKNOWN_CITY;
      const skill = skillById.get(u.skillCanTeach) ?? UNKNOWN_SKILL;

      // Находим подкатегорию для навыка
      const subcategoryForSkill = subById.get(skill.subcategoryId) ?? UNKNOWN_SUBCATEGORY;

      // Находим категорию для подкатегории
      const categoryForSubcategory = categories.find(
        (cat) => cat.id === subcategoryForSkill.categoryId
      );

      const resolvedSubcats = Array.isArray(u.subcategoriesWantToLearn)
        ? u.subcategoriesWantToLearn.map((id) => {
            const subcat = subById.get(id) ?? UNKNOWN_SUBCATEGORY;
            return {
              ...subcat,
              category: categoryById.get(subcat.categoryId),
            };
          })
        : [];

      return {
        ...u,
        location: city,
        skillCanTeach: {
          ...skill,
          subcategory: subcategoryForSkill,
          category: categoryForSubcategory,
        },
        subcategoriesWantToLearn: resolvedSubcats,
      };
    });

    return users;
  }
);

// ---------- TYPES ----------
export type Credentials = {
  id: number;
  email: string;
  password: string;
};

export type NewUserPayload = {
  profile: Omit<User, 'id' | 'liked' | 'likedUserIds'>;
  email: string;
  password: string;
};

export type UpdateUserPayload = {
  id: number;
  changes: Partial<Omit<User, 'id' | 'liked' | 'likedUserIds'>> & {
    email?: string;
    password?: string;
  };
};

export interface ToggleLikePayload {
  currentUserId: number;
  targetUserId: number;
}

export interface UserState {
  users: User[];
  currentUser: User | null;
  credentialsByEmail: Record<string, Credentials>;
  nextUserId: number;
  isLoading: boolean;
  error: string | null;
}

const getStoredUser = (): User | null => {
  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
};

const initialState: UserState = {
  users: getStoredUsers(),
  currentUser: getStoredUser(),
  credentialsByEmail: {},
  nextUserId: 51,
  isLoading: false,
  error: null,
};

// ---------- SLICE ----------
export const userSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    // регистрация: добавляем нового пользователя + сохраняем креденшалы
    addUser: (state, action: PayloadAction<NewUserPayload>) => {
      const { profile, email, password } = action.payload;

      // email должен быть уникальным
      if (state.credentialsByEmail[email]) {
        state.error = 'Пользователь с таким email уже существует';
        return;
      }

      const id = state.nextUserId;

      const newUser: User = {
        id,
        ...profile,
        liked: 0,
        likedUserIds: [],
      };

      state.users.push(newUser);
      state.credentialsByEmail[email] = { id, email, password };
      state.nextUserId += 1;
    },

    // Базовые экшены для управления состоянием (валидация/авторизация)
    setCurrentUser: (state, action: PayloadAction<User | null>) => {
      state.currentUser = action.payload;
      if (action.payload) {
        localStorage.setItem('currentUser', JSON.stringify(action.payload));
      } else {
        localStorage.removeItem('currentUser');
      }
    },

    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    // редактирование: обновляем профильные поля + (опционально) email/password
    updateUser: (state, action: PayloadAction<UpdateUserPayload>) => {
      const { id, changes } = action.payload;
      const user = state.users.find((u) => u.id === id);
      if (!user) return;

      const { email, password, ...profileChanges } = changes;

      // Приведение даты
      if (profileChanges.location && typeof profileChanges.location !== 'object') {
        profileChanges.location = { id: Number(profileChanges.location), name: '' };
      }

      Object.assign(user, profileChanges);

      if (email !== undefined) {
        user.email = email;
      }
      setStoredUsers(state.users);

      // обновление email/password
      if (email !== undefined || password !== undefined) {
        const currentEntry = Object.values(state.credentialsByEmail).find((c) => c.id === id);

        if (!currentEntry && email) {
          state.credentialsByEmail[email] = { id, email, password: password ?? '' };
        } else if (currentEntry) {
          const oldEmail = currentEntry.email;
          const nextEmail = email ?? oldEmail;
          const nextPassword = password ?? currentEntry.password;

          if (nextEmail !== oldEmail && state.credentialsByEmail[nextEmail]) {
            state.error = 'Пользователь с таким email уже существует';
            return;
          }

          if (nextEmail !== oldEmail) {
            delete state.credentialsByEmail[oldEmail];
            state.credentialsByEmail[nextEmail] = { id, email: nextEmail, password: nextPassword };
          } else {
            state.credentialsByEmail[oldEmail] = { id, email: oldEmail, password: nextPassword };
          }
        }
      }

      // обновление currentUser и localStorage
      if (state.currentUser?.id === id) {
        state.currentUser = { ...user };
        localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
      }
    },

    // лайки + счетчик liked у targetUser
    // В toggleLike замените весь редьюсер на:
    toggleLike: (state, action: PayloadAction<ToggleLikePayload>) => {
      const { currentUserId, targetUserId } = action.payload;

      // 🔹 запрет лайкать себя
      if (currentUserId === targetUserId) return;

      const currentUser = state.users.find((u) => u.id === currentUserId);
      const targetUser = state.users.find((u) => u.id === targetUserId);

      if (!currentUser || !targetUser) return;

      const hasLike = currentUser.likedUserIds?.includes(targetUserId);

      if (hasLike) {
        currentUser.likedUserIds = currentUser.likedUserIds?.filter((id) => id !== targetUserId);
        targetUser.liked = Math.max(0, (targetUser.liked ?? 0) - 1);
      } else {
        currentUser.likedUserIds = currentUser.likedUserIds ?? [];
        currentUser.likedUserIds.push(targetUserId);
        targetUser.liked = (targetUser.liked ?? 0) + 1;
      }

      if (state.currentUser?.id === currentUserId) {
        state.currentUser = { ...currentUser };
        localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
      }

      setStoredUsers(state.users);
    },

    // сбросить ошибку
    clearUsersError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getUsersThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getUsersThunk.fulfilled, (state, action) => {
        state.isLoading = false;

        const loaded = action.payload;

        // Сохраняем пользователей с email, но без password
        state.users = loaded.map((u) => {
          const { password, ...safeUser } = u;
          return safeUser; // Email остается!
        });

        // Остальной код без изменений...
        state.credentialsByEmail = {};
        for (const u of loaded) {
          if (u.email) {
            state.credentialsByEmail[u.email] = {
              id: u.id,
              email: u.email,
              password: u.password ?? '',
            };
          }
        }

        const maxId = state.users.reduce((max, u) => Math.max(max, u.id), 0);
        state.nextUserId = maxId + 1;
      })
      .addCase(getUsersThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Ошибка загрузки пользователей';
      });
  },
});

export const { addUser, updateUser, toggleLike, setCurrentUser, setError, clearUsersError } =
  userSlice.actions;
export default userSlice.reducer;
