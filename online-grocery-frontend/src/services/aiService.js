import api from './api';

export const generateBudgetPlan = async (
    budget,
    familySize,
    shopId
) => {

    try {

        const requestBody = {
            budget: Number(budget),
            familySize: Number(familySize)
        };


        if (shopId !== null && shopId !== undefined && shopId !== '') {
            requestBody.shopId = Number(shopId);
        }


        const response = await api.post(
            '/ai/budget-plan',
            requestBody
        );


        return response.data;


    } catch (error) {

        console.error(
            "AI Budget Plan Error:",
            error
        );


        throw (
            error.response?.data?.message ||
            error.response?.data ||
            error.message
        );

    }
};