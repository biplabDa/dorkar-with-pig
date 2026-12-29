import {apiRequest} from '../../services/api';

export const getPigSummary = month =>
  apiRequest(`/pig/summary?month=${encodeURIComponent(month)}`);

export const getPigExpenses = (month, options = {}) => {
  const query = `month=${encodeURIComponent(month)}&search=${encodeURIComponent(options.search || '')}&limit=${encodeURIComponent(options.limit || 30)}&offset=${encodeURIComponent(options.offset || 0)}`;
  return apiRequest(`/pig/expenses?${query}`);
};

export const createPigExpense = expense =>
  apiRequest('/pig/expenses', {method: 'POST', body: expense});

export const updatePigExpense = (id, expense) =>
  apiRequest(`/pig/expenses/${encodeURIComponent(id)}`, {method: 'PUT', body: expense});

export const deletePigExpense = id =>
  apiRequest(`/pig/expenses/${encodeURIComponent(id)}`, {method: 'DELETE'});

export const getPigExpenseCategories = () => apiRequest('/pig/categories');
export const createPigExpenseCategory = name => apiRequest('/pig/categories', {method: 'POST', body: {name}});
export const updatePigExpenseCategory = (id, name) => apiRequest(`/pig/categories/${encodeURIComponent(id)}`, {method: 'PUT', body: {name}});
export const deletePigExpenseCategory = id => apiRequest(`/pig/categories/${encodeURIComponent(id)}`, {method: 'DELETE'});

export const getPigIncome = (month, options = {}) => {
  const query = `month=${encodeURIComponent(month)}&search=${encodeURIComponent(options.search || '')}&limit=${encodeURIComponent(options.limit || 30)}&offset=${encodeURIComponent(options.offset || 0)}`;
  return apiRequest(`/pig/income?${query}`);
};
export const createPigIncome = income => apiRequest('/pig/income', {method: 'POST', body: income});
export const updatePigIncome = (id, income) => apiRequest(`/pig/income/${encodeURIComponent(id)}`, {method: 'PUT', body: income});
export const deletePigIncome = id => apiRequest(`/pig/income/${encodeURIComponent(id)}`, {method: 'DELETE'});
export const getPigExport = month => apiRequest(`/pig/export?month=${encodeURIComponent(month)}`);
export const getPigInvestments = (month, options = {}) => {
  const query = `month=${encodeURIComponent(month)}&search=${encodeURIComponent(options.search || '')}&limit=${encodeURIComponent(options.limit || 30)}&offset=${encodeURIComponent(options.offset || 0)}`;
  return apiRequest(`/pig/investments?${query}`);
};
export const createPigInvestment = investment => apiRequest('/pig/investments', {method: 'POST', body: investment});
export const updatePigInvestment = (id, investment) => apiRequest(`/pig/investments/${encodeURIComponent(id)}`, {method: 'PUT', body: investment});
export const deletePigInvestment = id => apiRequest(`/pig/investments/${encodeURIComponent(id)}`, {method: 'DELETE'});
