const paginate = ({ page, limit }) => {
  const parsedPage = parseInt(page, 10);
  const parsedLimit = parseInt(limit, 10);

  const safePage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
  const safeLimit =
    Number.isNaN(parsedLimit) || parsedLimit < 1
      ? 12
      : Math.min(parsedLimit, 50);

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
};

export const totalPages = (total, limit) => (total === 0 ? 1 : Math.ceil(total / limit));

export default paginate;