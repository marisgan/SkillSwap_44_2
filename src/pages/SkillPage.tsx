import React, { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SkillPageUI } from './SkillPage/SkillPageUI';
import type { User, Skill } from '../api/types';
import { useAppDispatch, useAppSelector } from '../app/providers/store';

import { selectSkillById, fetchSkillById } from '../entities/skills/model/skillsSlice';
import { selectAllUsers, toggleLike } from '../entities/user/model';
import { selectCurrentUser } from '../entities/user/model/selectors';
import {
  selectSubcategoryById,
  selectSubcategoryIdsByCategoryId,
} from '../entities/subcategory/model/selectors';

import { fetchSubcategories } from '../entities/subcategory/model/subcategorySlice';
import { createRequestAndNotify, selectHasPendingRequest } from '../features/requests';

export interface UserWithSkill extends Omit<User, 'skillCanTeach' | 'subcategoriesWantToLearn'> {
  skillCanTeach: Skill;
  location: { id: number; name: string };
  subcategoriesWantToLearn?: {
    id: number;
    name: string;
  }[];
}

const SkillPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const authUser = useAppSelector(selectCurrentUser);

  // Подгружаем навык
  const skillData = useAppSelector(selectSkillById(Number(id)));

  useEffect(() => {
    if (!skillData && id) {
      dispatch(fetchSkillById(Number(id)));
    }
  }, [dispatch, id, skillData]);

  // Подгружаем все подкатегории
  const subcategoryState = useAppSelector((state) => state.subcategory);
  useEffect(() => {
    if (!subcategoryState.subcategories.length) {
      dispatch(fetchSubcategories());
    }
  }, [dispatch, subcategoryState.subcategories.length]);

  // Инфо по текущей подкатегории
  const subcategoryInfo = useAppSelector(selectSubcategoryById(skillData?.subcategoryId ?? -1));

  // Массив id подкатегорий категории
  const categoryInfo = useAppSelector(
    selectSubcategoryIdsByCategoryId(subcategoryInfo?.categoryId ?? -1)
  );

  const allUsers = useAppSelector(selectAllUsers) as unknown as UserWithSkill[];

  // Похожие пользователи
  const similarUsersData = allUsers.filter((user) => {
    const skillId = user.skillCanTeach?.id;
    return skillId !== undefined && categoryInfo.includes(skillId) && skillId !== skillData?.id;
  });

  // Владелец навыка
  const ownerData = useMemo<UserWithSkill | undefined>(() => {
    if (!skillData || !allUsers) return undefined;

    return allUsers.find((user) => user.skillCanTeach?.id === skillData.id);
  }, [allUsers, skillData]);

  const isLiked = authUser?.likedUserIds?.includes(ownerData?.id ?? -1) ?? false;

  const requestSent = useAppSelector(
    selectHasPendingRequest({
      skillId: ownerData?.skillCanTeach?.id ?? -1,
      fromUserId: authUser?.id ?? -1,
      toUserId: ownerData?.id ?? -1,
    })
  );

  const isOwner = (authUser?.id ?? -1) === (ownerData?.id ?? -2);

  const handleLikeClick = () => {
    if (!authUser || !ownerData) return;
    dispatch(
      toggleLike({
        currentUserId: authUser.id,
        targetUserId: ownerData.id,
      })
    );
  };

  const handleShareClick = (skillId: number) => {
    console.log('Поделиться навыком:', skillId);
  };

  const handleMoreDetailsClick = (skillId: number) => {
    if (!authUser || !ownerData) return;
    if (authUser.id === ownerData.id) return;

    dispatch(
      createRequestAndNotify({
        skillId,
        fromUserId: authUser.id,
        toUserId: ownerData.id,
      })
    );
  };

  const handleMoreOptionsClick = (skillId: number) => {
    console.log('Доп опции:', skillId);
  };

  const handleUserClick = (userId: number) => {
    navigate(`/skill/${userId}`);
  };

  const handleLikeSimilarUser = (targetUserId: number) => {
    if (!authUser) return;
    dispatch(
      toggleLike({
        currentUserId: authUser.id,
        targetUserId,
      })
    );
  };

  return (
    <SkillPageUI
      skill={ownerData?.skillCanTeach ?? null}
      skillOwner={ownerData ?? null}
      similarUsers={similarUsersData}
      isLoading={!ownerData || subcategoryState.isLoading}
      isLiked={isLiked}
      requestSent={requestSent}
      isOwner={isOwner}
      error={!ownerData}
      onLikeClick={handleLikeClick}
      onLikeSimilarUser={handleLikeSimilarUser}
      onShareClick={handleShareClick}
      onMoreDetailsClick={handleMoreDetailsClick}
      onMoreOptionsClick={handleMoreOptionsClick}
      onUserClick={handleUserClick}
    />
  );
};

export default SkillPage;
