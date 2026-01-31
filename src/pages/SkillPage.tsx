import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SkillPageUI } from './SkillPage/SkillPageUI';
import type { User, Skill } from '../api/types';
import { useAppDispatch, useAppSelector } from '../app/providers/store';

import { selectSkillById } from '../entities/skills/model';
import { selectAllUsers, toggleLike } from '../entities/user/model';
import { selectCurrentUser } from '../entities/user/model/selectors';

import {
  selectSubcategoryById,
  selectSubcategoryIdsByCategoryId,
} from '../entities/subcategory/model/selectors';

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

  const skillData = useAppSelector(selectSkillById(Number(id)));

  const subcategoryInfo = useAppSelector(selectSubcategoryById(skillData?.subcategoryId ?? -1));

  const categoryInfo = useAppSelector(
    selectSubcategoryIdsByCategoryId(subcategoryInfo?.categoryId ?? -1)
  );

  const allUsers = useAppSelector(selectAllUsers) as unknown as UserWithSkill[];

  const similarUsersData = useMemo(() => {
    if (!categoryInfo?.length || !skillData?.id) return [];

    return allUsers.filter((user) => {
      const skillId = user.skillCanTeach?.id;
      return skillId !== undefined && categoryInfo.includes(skillId) && skillId !== skillData.id;
    });
  }, [allUsers, categoryInfo, skillData]);

  const ownerData = useMemo<UserWithSkill | undefined>(() => {
    if (!skillData || !allUsers) return undefined;

    return allUsers.find((user) => {
      return user.skillCanTeach?.id === skillData.id;
    });
  }, [allUsers, skillData]);

  const isLiked = authUser?.likedUserIds?.includes(ownerData?.id ?? -1) ?? false;

  const [liked, setLiked] = React.useState(isLiked);

  const requestSent = useAppSelector(
    selectHasPendingRequest({
      skillId: ownerData?.skillCanTeach?.id ?? -1,
      fromUserId: authUser?.id ?? -1,
      toUserId: ownerData?.id ?? -1,
    })
  );

  const isOwner = (authUser?.id ?? -1) === (ownerData?.id ?? -2);

  const handleLikeClick = (skillId: number) => {
    if (!authUser || !ownerData) return;
    setLiked((prev) => !prev);
    dispatch(
      toggleLike({
        currentUserId: authUser.id,
        targetUserId: ownerData.id,
      })
    );
    console.log('Лайк для навыка:', skillId);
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

  return (
    <SkillPageUI
      skill={ownerData?.skillCanTeach ?? null}
      skillOwner={ownerData ?? null}
      similarUsers={similarUsersData}
      isLoading={!ownerData}
      isLiked={liked}
      requestSent={requestSent}
      isOwner={isOwner}
      error={!ownerData}
      onLikeClick={handleLikeClick}
      onShareClick={handleShareClick}
      onMoreDetailsClick={handleMoreDetailsClick}
      onMoreOptionsClick={handleMoreOptionsClick}
      onUserClick={handleUserClick}
    />
  );
};

export default SkillPage;