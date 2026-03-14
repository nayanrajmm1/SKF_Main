declare module 'papaparse' {
  type ParseConfig<T> = {
    header?: boolean;
    skipEmptyLines?: boolean;
  };

  type ParseResult<T> = {
    data: T[];
  };

  const Papa: {
    parse<T>(input: string, config?: ParseConfig<T>): ParseResult<T>;
  };

  export default Papa;
}
