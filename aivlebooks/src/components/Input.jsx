function Input({
    id,
    as = 'input',
    title = '',
    ...props
}) {
    const Element = as === 'textarea' ? 'textarea' : 'input';

    return (
        <div className="flex flex-col gap-1 w-full">
            {title && (
                <label className="flex min-w-[100px] pt-2" htmlFor={id}>
                    {title}
                </label>
            )}

            <Element
                id={id}
                className={`w-full border border-gray-300 p-2 rounded-[4px]
                    disabled:bg-gray-100
                    disabled:text-gray-400
                    disabled:border-gray-200
                    disabled:placeholder:text-gray-400
                    disabled:cursor-not-allowed
                    ${as === 'textarea' ? 'h-[308px] resize-none' : ''}
                `}
                {...props}
            />
        </div>
    );
}

export default Input;