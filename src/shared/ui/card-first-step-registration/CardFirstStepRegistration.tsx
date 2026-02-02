import React, { useState, useEffect } from 'react';
import { Button } from '../button';
import { TextInput } from '../textinput/TextInput';
import styles from './CardFirstStepRegistration.module.css';
import googleIcon from '../../assets/Google.png';
import appleIcon from '../../assets/Apple.png';

export interface CardFirstStepRegistrationProps {
  /** Данные формы (email и пароль) */
  data: {
    email?: string;
    password?: string;
  };

  /** Ошибки валидации полей формы */
  errors?: {
    email?: string; // Ошибка для поля email
    password?: string; // Ошибка для поля пароля
    confirmPassword?: string; // Ошибка для подтверждения пароля
  };

  /**
   * Колбэк для обновления данных формы
   * @param data - Обновлённые данные формы (email и/или password)
   */
  onChange: (data: { email?: string; password?: string }) => void;

  /** Колбэк для перехода к следующему шагу регистрации */
  onNext: () => void;

  onBlur?: (field: string) => void;
}

export const CardFirstStepRegistration: React.FC<CardFirstStepRegistrationProps> = ({
  data,
  errors,
  onChange,
  onNext,
  onBlur,
}) => {
  // Локальное состояние для ошибок (имеет приоритет над props.errors)
  const [localErrors, setLocalErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  // Валидация email
  const validateEmail = (email: string | undefined): string | undefined => {
    if (!email) return 'Email обязателен';
    if (!/^\S+@\S+\.\S+$/.test(email)) return 'Некорректный email';
    return undefined;
  };

  // Валидация пароля
  const validatePassword = (password: string | undefined): string | undefined => {
    if (!password) return 'Пароль обязателен';
    if (password.length < 8) return 'Пароль должен быть не менее 8 символов';
    if (!/[A-Z]/.test(password)) return 'Пароль должен содержать заглавную букву';
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return 'Пароль должен содержать спецсимвол';
    return undefined;
  };

  // Обработчик изменения email
  const handleEmailChange = (value: string) => {
    const emailError = validateEmail(value);
    
    onChange({ ...data, email: value });
    
    setLocalErrors(prev => ({
      ...prev,
      email: emailError
    }));

    if (onBlur) {
      onBlur('email');
    }
  };

  // Обработчик изменения пароля
  const handlePasswordChange = (value: string) => {
    const passwordError = validatePassword(value);
    
    onChange({ ...data, password: value });
    
    setLocalErrors(prev => ({
      ...prev,
      password: passwordError
    }));

    if (onBlur) {
      onBlur('password');
    }
  };

  // Обработчик кнопки "Далее"
  const handleNextClick = () => {
    const emailError = validateEmail(data.email);
    const passwordError = validatePassword(data.password);

    setLocalErrors({
      email: emailError,
      password: passwordError
    });

    // Если есть ошибки — не переходим
    if (emailError || passwordError) {
      return;
    }

    onNext();
  };

  // Синхронизация локальных ошибок при изменении data (если родитель обновил извне)
  useEffect(() => {
    const emailError = validateEmail(data.email);
    const passwordError = validatePassword(data.password);
    setLocalErrors({
      email: emailError,
      password: passwordError
    });
  }, [data.email, data.password]);

  // Определяем финальные ошибки: приоритет — локальные, но можно переопределить через props
  const finalErrors = {
    email: errors?.email ?? localErrors.email,
    password: errors?.password ?? localErrors.password
  };

  return (
    <div className={styles.container}>
      {/* Кнопки соцсетей */}
      <Button
        variant='secondary'
        size='full'
        onClick={() => {}}
        className={styles.socialButton}
      >
        <img src={googleIcon} alt='Google logo' style={{ width: 24, height: 24, marginRight: 0 }} />
        Продолжить с Google
      </Button>

      <Button
        variant='secondary'
        size='full'
        onClick={() => {}}
        className={styles.socialButton}
      >
        <img src={appleIcon} alt='Apple logo' style={{ width: 24, height: 24, marginRight: 0 }} />
        Продолжить с Apple
      </Button>

      <div className={styles.divider}>
        <span>или</span>
      </div>

      {/* Поле email */}
      <div className={styles.formField}>
        <TextInput
          type='text'
          label='Email'
          placeholder='Введите email'
          value={data.email || ''}
          onChange={handleEmailChange}
          onBlur={() => {
            const emailError = validateEmail(data.email);
            setLocalErrors(prev => ({ ...prev, email: emailError }));
            if (onBlur) onBlur('email');
          }}
          error={finalErrors.email}
          className={finalErrors.email ? styles.errorInput : ''}
        />
      </div>

      {/* Поле пароля */}
      <div className={styles.formField}>
        <TextInput
          label='Пароль'
          placeholder='Придумайте надёжный пароль'
          type='password'
          value={data.password || ''}
          onChange={handlePasswordChange}
          onBlur={() => {
            const passwordError = validatePassword(data.password);
            setLocalErrors(prev => ({ ...prev, password: passwordError }));
            if (onBlur) onBlur('password');
          }}
          hint='Пароль должен содержать не менее 8 знаков, заглавную букву и спецсимвол'
          error={finalErrors.password}
        />
        {!finalErrors.password && data.password && (
          <span className={styles.successMessage}>
            {data.password.length >= 8 &&
              /[A-Z]/.test(data.password) &&
              /[!@#$%^&*(),.?":{}|<>]/.test(data.password)
                ? 'Надёжный'
                : 'Слабый'}
          </span>
        )}
      </div>

      {/* Кнопка "Далее" */}
      <Button
        variant='primary'
        children='Далее'
        size='full'
        onClick={handleNextClick}
        disabled={!!(finalErrors.email || finalErrors.password)}
        className={styles.nextButton}
      />
    </div>
  );
};
