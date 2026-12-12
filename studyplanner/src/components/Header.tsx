import React from 'react'


const Header = () => {
  return (
    <>
        <header className='border-b border-gray-200 bg-white'>
            <div className='mx-auto flex max-w-7xl items-center justify-between px-5 py-5'>
                <div>

                <h1>Study Planner</h1>
                <p>
                    Your Personal study planner
                </p>
                </div>
            </div>
            <div className='rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600'>
                Stay Focused
            </div>
        </header>
    </>
  )
}

export default Header