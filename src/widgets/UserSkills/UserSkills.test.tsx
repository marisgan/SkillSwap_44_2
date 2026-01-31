import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import UserSkills from './UserSkills';
import { userSlice } from '../../entities/user/model/userSlice';
import type { User, City, Category, Subcategory, Skill } from '../../api/types';

interface AuthState {
  currentUserId: number | null;
}

interface RootState {
  users: ReturnType<typeof userSlice.reducer>;
  auth: AuthState;
}

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

jest.mock('../../shared/lib/hooks/useCategoryTag', () => ({
  useCategoryTag: () => jest.fn(() => 'default'),
}));

jest.mock('../../shared/ui/button', () => ({
  Button: ({ children, variant, onClick, ...props }: any) => (
    <button
      data-testid={`button-${variant}`}
      onClick={onClick}
      className={`button-${variant}`}
      {...props}
    >
      {children}
    </button>
  ),
}));

jest.mock('../../shared/ui/tag', () => ({
  Tag: ({ type, children, ...props }: any) => (
    <span data-testid="tag" className={`tag-${type}`} {...props}>
      {children}
    </span>
  ),
}));


jest.mock('./SkillEditForm', () => ({
  SkillEditForm: ({ onSubmit, onCancel, isEditing, errors, initialData }: any) => (
    <div data-testid="skill-edit-form">
      <div data-testid="form-is-editing">{isEditing ? 'editing' : 'creating'}</div>
      {errors.canTeach && <div data-testid="form-error">{errors.canTeach}</div>}
      <button
        data-testid="form-submit"
        onClick={() => onSubmit({
          skillName: initialData?.skillName || 'Test Skill',
          description: initialData?.description || 'Test Description',
        })}
      >
        Submit
      </button>
      <button data-testid="form-cancel" onClick={onCancel}>
        Cancel
      </button>
    </div>
  ),
}));

const UNKNOWN_CITY: City = { id: -1, name: 'Неизвестный город' };
const MOCK_CATEGORY: Category = { id: 1, name: 'Программирование' };
const MOCK_SUBCATEGORY: Subcategory = {
  id: 1,
  name: 'JavaScript',
  categoryId: 1,
};
const MOCK_SKILL: Skill = {
  id: 101,
  subcategoryId: 1,
  name: 'Интенсив по JavaScript',
  description: 'Научу основам JavaScript и современным фреймворкам.',
  category: MOCK_CATEGORY,
  subcategory: MOCK_SUBCATEGORY,
};

const createMockStore = (preloadedState?: Partial<RootState>) => {
  return configureStore({
    reducer: {
      users: userSlice.reducer,
      auth: (state: AuthState = { currentUserId: null }) => state,
    },
    preloadedState: {
      users: {
        users: [],
        currentUser: null,
        credentialsByEmail: {},
        nextUserId: 51,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: null },
      ...preloadedState,
    } as RootState,
  });
};

describe('UserSkills Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global as any).URL.createObjectURL = jest.fn(() => 'blob:mock-url');
    (window as any).confirm = jest.fn(() => true);
  });

  describe('Неавторизованный пользователь', () => {
    it('показывает сообщение о необходимости авторизации', () => {
      const store = createMockStore();

      render(
        <Provider store={store}>
          <MemoryRouter>
            <UserSkills />
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByText('Необходима авторизация')).toBeInTheDocument();
    });
  });

  describe('Авторизованный пользователь без навыка', () => {
    const mockUser: User = {
      id: 1,
      avatarUrl: 'https://example.com/avatar.jpg',
      name: 'Анна Иванова',
      location: UNKNOWN_CITY,
      dateOfBirth: '1990-01-01',
      gender: 'female',
      email: 'anna@example.com',
      password: 'secret',
      about: 'Люблю учить и учиться!',
      liked: 3,
      likedUserIds: [2, 3],
      skillCanTeach: undefined,
      subcategoriesWantToLearn: [MOCK_SUBCATEGORY],
      images: [],
    };

    it('показывает пустое состояние', () => {
      const store = createMockStore({
        users: {
          users: [mockUser],
          currentUser: mockUser,
          credentialsByEmail: {},
          nextUserId: 52,
          isLoading: false,
          error: null,
        },
        auth: { currentUserId: 1 },
      });

      render(
        <Provider store={store}>
          <MemoryRouter>
            <UserSkills />
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByText('Мои навыки')).toBeInTheDocument();
      expect(screen.getByText('У вас пока нет навыков')).toBeInTheDocument();
    });
  });

describe('Пользователь с навыком', () => {
  const mockUserWithSkill: User = {
    id: 1,
    avatarUrl: 'https://example.com/avatar.jpg',
    name: 'Анна Иванова',
    location: UNKNOWN_CITY,
    dateOfBirth: '1990-01-01',
    gender: 'female',
    email: 'anna@example.com',
    password: 'secret',
    about: 'Люблю учить и учиться!',
    liked: 3,
    likedUserIds: [2, 3],
    skillCanTeach: MOCK_SKILL,
    subcategoriesWantToLearn: [MOCK_SUBCATEGORY],
    images: ['https://example.com/image.jpg'],
  };

  it('отображает информацию о навыке', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText('Мой навык')).toBeInTheDocument();

    const skillHeading = screen.getByRole('heading', { 
      name: 'Интенсив по JavaScript',
      level: 3 
    });
    expect(skillHeading).toBeInTheDocument();
    
    expect(screen.getByText('Я обучаю')).toBeInTheDocument();
    
    expect(
      screen.getByText('Научу основам JavaScript и современным фреймворкам.')
    ).toBeInTheDocument();

    expect(screen.getByTestId('tag')).toHaveTextContent('Интенсив по JavaScript');

    const image = screen.getByAltText('Интенсив по JavaScript'); 
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');

    expect(screen.getByText('Редактировать')).toBeInTheDocument();
    expect(screen.getByText('Удалить')).toBeInTheDocument();
  });

  it('переходит в режим редактирования при нажатии кнопки', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    const editButton = screen.getByText('Редактировать');
    fireEvent.click(editButton);

    expect(screen.getByText('Редактирование навыка')).toBeInTheDocument();
    expect(screen.getByTestId('skill-edit-form')).toBeInTheDocument();
  });

  it('возвращается из режима редактирования при отмене', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    const { rerender } = render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByText('Редактировать'));
    
    rerender(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    const cancelButton = screen.getByTestId('form-cancel');
    fireEvent.click(cancelButton);

    expect(screen.getByText('Мой навык')).toBeInTheDocument();
    expect(screen.queryByTestId('skill-edit-form')).not.toBeInTheDocument();
  });

  it('показывает подтверждение при удалении навыка', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    window.confirm = jest.fn(() => true);

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    const deleteButton = screen.getByText('Удалить');
    fireEvent.click(deleteButton);

    expect(window.confirm).toHaveBeenCalledWith(
      'Удалить навык? Это действие нельзя отменить.'
    );
  });

  it('не удаляет навык если пользователь отменил действие', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    const dispatchSpy = jest.spyOn(store, 'dispatch');
    window.confirm = jest.fn(() => false); 

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    const deleteButton = screen.getByText('Удалить');
    fireEvent.click(deleteButton);

    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it('не отображает изображение если его нет', () => {
    const userWithoutImage = {
      ...mockUserWithSkill,
      images: [], 
    };

    const store = createMockStore({
      users: {
        users: [userWithoutImage],
        currentUser: userWithoutImage,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.queryByAltText('Интенсив по JavaScript')).not.toBeInTheDocument();
  });

  it('показывает "Нет описания" если описание отсутствует', () => {
    const userWithSkillNoDescription = {
      ...mockUserWithSkill,
      skillCanTeach: {
        ...MOCK_SKILL,
        description: '', 
      },
    };

    const store = createMockStore({
      users: {
        users: [userWithSkillNoDescription],
        currentUser: userWithSkillNoDescription,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText('Нет описания')).toBeInTheDocument();
  });

  it('диспатчит действие updateUser при сохранении изменений', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    const dispatchSpy = jest.spyOn(store, 'dispatch');

    const { rerender } = render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByText('Редактировать'));
    
    rerender(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByTestId('form-submit'));

    expect(dispatchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'users/updateUser',
        payload: expect.objectContaining({
          id: 1,
          changes: expect.any(Object),
        }),
      })
    );
  });

  it('имеет кнопку отмены в заголовке формы редактирования', () => {
    const store = createMockStore({
      users: {
        users: [mockUserWithSkill],
        currentUser: mockUserWithSkill,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    const { rerender } = render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.click(screen.getByText('Редактировать'));
    
    rerender(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId('button-tertiary')).toHaveTextContent('Отмена');
  });

  it('обрабатывает навык без категории', () => {
    const userWithSkillNoCategory = {
      ...mockUserWithSkill,
      skillCanTeach: {
        ...MOCK_SKILL,
        category: undefined,
        subcategory: undefined,
      },
    };

    const store = createMockStore({
      users: {
        users: [userWithSkillNoCategory],
        currentUser: userWithSkillNoCategory,
        credentialsByEmail: {},
        nextUserId: 52,
        isLoading: false,
        error: null,
      },
      auth: { currentUserId: 1 },
    });

    render(
      <Provider store={store}>
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <UserSkills />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText('Интенсив по JavaScript')).toBeInTheDocument();
    expect(screen.getByText('Редактировать')).toBeInTheDocument();
  });
});
});