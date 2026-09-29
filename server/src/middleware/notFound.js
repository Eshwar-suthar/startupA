import ApiError from '../utils/ApiError.js';

const notFound = (req, res, next) => {
  next(new ApiError(404, 'रूट नहीं मिला।'));
};

export default notFound;