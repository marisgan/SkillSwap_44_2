import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Skill } from '../../../api/types';
import { getSkills } from '../../../api/';
import type { RootState } from '../../../app/providers/store';

interface SkillsState {
  skills: Skill[];
  isLoading: boolean;
  error: string | null;
}

const initialState: SkillsState = {
  skills: [],
  isLoading: false,
  error: null,
};

export const fetchSkills = createAsyncThunk<Skill[]>('skills/fetchSkills', async () => {
  const data: Skill[] = await getSkills();
  return data;
});

export const fetchSkillById = createAsyncThunk<Skill, number>(
  'skills/fetchSkillById',
  async (id) => {
    const skills = await getSkills(); // если есть отдельный API для одного навыка — лучше его использовать
    const skill = skills.find((s) => s.id === id);
    if (!skill) throw new Error('Навык не найден');
    return skill;
  }
);

export const selectSkillById = (id: number) => (state: RootState) =>
  state.skills.skills.find((skill) => skill.id === id);

const skillsSlice = createSlice({
  name: 'skills',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSkills.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSkills.fulfilled, (state, action) => {
        state.skills = action.payload;
        state.isLoading = false;
      })
      .addCase(fetchSkills.rejected, (state, action) => {
        state.error = action.error.message || 'Ошибка загрузки навыков';
        state.isLoading = false;
      })
      .addCase(fetchSkillById.fulfilled, (state, action) => {
        const index = state.skills.findIndex((s) => s.id === action.payload.id);
        if (index >= 0) state.skills[index] = action.payload;
        else state.skills.push(action.payload);
        state.isLoading = false;
      })
      .addCase(fetchSkillById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSkillById.rejected, (state, action) => {
        state.error = action.error.message || 'Ошибка загрузки навыка';
        state.isLoading = false;
      });
  },
});

export default skillsSlice.reducer;
