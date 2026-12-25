import  API from './axios';

/* --------------------------
   GET USER PROFILE
---------------------------*/
export const getUserProfile = async (userId) => {
  const {data} = await API.get(`/users/${userId}`);

  return data;
}

/* --------------------------
   FOLLOW / UNFOLLOW
---------------------------*/
export const toggleFollow = async (userId) => {
  const {data} = await API.patch(`/users/${userId}/follow`)

  return data;
}

/* --------------------------
   SEARCH USERS — PAGINATED
--------------------------- */

export const searchUsers = async ({
  query,
  page = 1,
  limit = 12,
}) => {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
    limit: String(limit),
  });

  const { data } = await API.get(
    `/users/search?${params.toString()}`
  );

  return data;
};



/* -----------------------------
   Followers
------------------------------ */
export const getFollowers = async (userId) => {
  const {data} = await API.get(`/users/${userId}/followers`);

  return data;
}


/* -----------------------------
   Following
------------------------------ */
export const getFollowing = async (userId) => {
  const {data} = await API.get(`/users/${userId}/following`)

  return data;
}


export const checkUsername = async (
  username
) => {
  const params =
    new URLSearchParams({
      username,
    });

  const { data } =
    await API.get(
      `/users/check-username?${params.toString()}`
    );

  return data;
};