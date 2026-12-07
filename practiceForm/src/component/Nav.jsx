import React from "react";
const Nav = () => {
  return (
    <div className="flex justify-between font-bold text-white align-middle h-[50px]">
      <div>Aborad Assignments</div>
      <div>
        <ul className="flex justify-between gap-5">
          <li>Home</li>
          <li>Categories</li>
          <li>Buy post credits</li>
          <li>Admin Dashboard</li>
          <li>
            <div>
              <select name="" id="">
                <option value="" hidden>
                  Tools
                </option>
                <option value="">Interview Preparation</option>
                <option value="">Document</option>
                <option value="">Career Blog</option>
                <option value="">Change Blog</option>
              </select>
            </div>
          </li>
        </ul>
      </div>
      <div className="flex justify-between gap-5">
        <button>+ Create Post</button>
        <button>🌐 EN ›</button>
        <button>🔔</button>
        <div>🐻</div>
      </div>
    </div>
  );
};

export default Nav;
