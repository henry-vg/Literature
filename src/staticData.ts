const requests = new Map<string, Promise<unknown>>();

export function loadData<T>(path: string): Promise<T> {
  let request = requests.get(path) as Promise<T> | undefined;
  if (!request) {
    request = fetch(path).then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load "${path}": ${response.status}`);
      }
      return response.json() as Promise<T>;
    });
    request.catch(() => requests.delete(path));
    requests.set(path, request);
  }
  return request;
}
