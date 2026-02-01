import React, { useState, useEffect } from 'react';
import { TextInput } from '../textinput/TextInput';
import { TextArea } from '../textarea';
import { Dropdown } from '../dropdown';
import { Button } from '../button';
import { Upload } from '../upload';
import styles from './CardThreeStepRegistration.module.css';

export interface CardThreeStepRegistrationProps {
  data: {
    skillName?: string;
    categoryId?: number;
    subcategoryId?: number;
    description?: string;
    image?: string;
    imagesBase64?: string;
  };
  errors?: {
    skillName?: string;
    categoryId?: string;
    subcategoryId?: string; // Добавлено: ошибка для подкатегории
    description?: string;
    canTeach?: string;
  };
  onChange: (data: Partial<CardThreeStepRegistrationProps['data']>) => void;
  onBlur?: (field: string) => void;
  onBack?: () => void;
  onNext?: () => void;
}

export const CardThreeStepRegistration: React.FC<CardThreeStepRegistrationProps> = ({
  data,
  errors,
  onChange,
  onBlur,
  onBack,
  onNext,
}) => {
  const [localErrors, setLocalErrors] = useState<{
    skillName?: string;
    categoryId?: string;
    subcategoryId?: string;
    description?: string;
  }>({});

  const [selectedCategories, setSelectedCategories] = useState<string>(
    data.categoryId != null ? data.categoryId.toString() : ''
  );

  const [selectedSubcategories, setSelectedSubcategories] = useState<string>(
    data.subcategoryId != null ? data.subcategoryId.toString() : ''
  );

  // Валидация полей
  const validateField = (field: string, value: any, required?: boolean): string | undefined => {
    if (!required) return undefined;

    switch (field) {
      case 'skillName':
        return value?.trim() ? undefined : 'Название навыка обязательно';
      case 'categoryId':
        return value ? undefined : 'Категория навыка обязательна';
      case 'subcategoryId':
        return value ? undefined : 'Подкатегория навыка обязательна';
      case 'description':
        return value?.trim() ? undefined : 'Описание обязательно';
      default:
        return undefined;
    }
  };

  // Обновляем локальные ошибки при изменении данных
  useEffect(() => {
    const newLocalErrors: { [k: string]: string | undefined } = {};

    // Поля, которые всегда обязательны
    ['skillName', 'categoryId', 'description'].forEach((field) => {
      const val = field === 'categoryId' ? data.categoryId : data[field as keyof typeof data];
      const error = validateField(field, val, true);
      if (error) newLocalErrors[field] = error;
    });

    // Подкатегория: проверяем, только если категория выбрана и подкатегории требуются
    if (data.categoryId) {
      // Здесь можно добавить логику: например, проверить, требует ли категория подкатегорий
      // Для примера считаем, что подкатегория всегда требуется (можно изменить по условию)
      const subcategoryError = validateField('subcategoryId', data.subcategoryId, true);
      if (subcategoryError) {
        newLocalErrors.subcategoryId = subcategoryError;
      }
    }

    setLocalErrors(newLocalErrors);
  }, [data.skillName, data.categoryId, data.subcategoryId, data.description]);


  // Финальные ошибки (приоритет: props.errors → localErrors)
  const finalErrors = {
    skillName: errors?.skillName ?? localErrors.skillName,
    categoryId: errors?.categoryId ?? localErrors.categoryId,
    subcategoryId: errors?.subcategoryId ?? localErrors.subcategoryId,
    description: errors?.description ?? localErrors.description,
    canTeach: errors?.canTeach,
  };

  // Можно ли перейти дальше?
  const canProceed = !Object.values(finalErrors).some(error => error);


  const handleCategoryChange = (ids: string) => {
    setSelectedCategories(ids);
    const categoryId: number = Number(ids);
    onChange({
      ...data,
      categoryId,
      subcategoryId: undefined, // сбрасываем подкатегорию при смене категорий
    });
    if (onBlur) onBlur('categoryId');
  };

  const handleSubcategoryChange = (ids: string) => {
    setSelectedSubcategories(ids);
    const subcategoryId: number = Number(ids);
    onChange({ ...data, subcategoryId });
    if (onBlur) onBlur('subcategoryId');
  };

  const handleUploadChange = (file: File | null) => {
    if (file === null) {
      onChange({
        ...data,
        image: undefined,
        imagesBase64: undefined,
      });
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    const fileToBase64 = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
      });
    };

    fileToBase64(file)
      .then((base64) => {
        onChange({
          ...data,
          image: imageUrl,
          imagesBase64: base64,
        });
      })
      .catch((err) => {
        console.error('Ошибка при конвертации файла в base64:', err);
        onChange({
          ...data,
          image: imageUrl,
          imagesBase64: undefined,
        });
      });
  };

  const handleNextClick = () => {
    // Повторная валидация перед переходом
    const hasErrors = Object.values(finalErrors).some(error => error);
    if (!hasErrors && onNext) {
      onNext();
    }
  };

  return (
    <div className={styles.registrationForm}>
      <div className={styles.inputGroup}>
        <TextInput
          placeholder='Введите название вашего навыка'
          value={data.skillName || ''}
          onChange={(val) => onChange({ skillName: val })}
          onBlur={() => onBlur?.('skillName')}
          type='text'
          label='Название навыка'
          error={finalErrors.skillName}
        />
      </div>

      <div className={styles.inputGroup}>
        <Dropdown
          label='Категория навыка'
          placeholder='Выберите категорию навыка'
          optionsFromJSON='category'
          value={selectedCategories || ''}
          onChange={handleCategoryChange}
          error={finalErrors.categoryId}
        />
      </div>

      <div className={styles.inputGroup}>
        <Dropdown
          label='Подкатегория навыка'
          placeholder={selectedCategories ? 'Выберите подкатегорию' : 'Сначала выберите категорию'}
          optionsFromJSON='subcategory'
          optionsFromJSONFilterId={selectedCategories ? Number(selectedCategories) : undefined}
          value={selectedSubcategories || ''}
          onChange={handleSubcategoryChange}
          disabled={!selectedCategories}
          error={finalErrors.subcategoryId} // Добавлено: отображение ошибки для подкатегории
        />
      </div>

      {finalErrors.canTeach && (
        <span className={styles.errorMessage}>{finalErrors.canTeach}</span>
      )}

      <div className={styles.inputGroup}>
        <TextArea
          label='Описание'
          placeholder='Коротко опишите, чему можете научить'
          value={data.description || ''}
          onChange={(val: string) => onChange({ description: val })}
          onBlur={() => onBlur?.('description')}
          error={finalErrors.description}
        />
      </div>

      <div className={styles.inputGroup}>
        <div className={styles.uploadContainer}>
          <Upload mode='image' onChange={handleUploadChange} />
        </div>
      </div>

      {(onBack || onNext) && (
        <div className={styles.buttonContainer}>
          <Button
            variant={'secondary'}
            children='Назад'
            size='content'
            onClick={onBack}
            disabled={!onBack}
            className={styles.backButton}
          />

          <Button
            variant={'primary'}
            children='Продолжить'
            size='content'
            onClick={handleNextClick}
            disabled={!canProceed || !onNext}
            className={styles.nextButton}
          />
        </div>
      )}
    </div>
  );
};

export default CardThreeStepRegistration;
