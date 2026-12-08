const style = `border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-700 
focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`

function SelectButton({
  title, 
  options = [], 
  value, 
  onChange,
  ...props
}) 
{
  return (
    <div className="flex flex-col gap-1 w-full">
      {title && <label className="flex min-w-[100px] pt-2">{title}</label>}
      <select
        className = "w-full border border-gray-300 rounded-[4px] appearance-none bg-[url('/ico_arrow_down.png')] bg-no-repeat bg-right bg-[length:1rem] p-2 pr-4 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        {...props}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

export default SelectButton;