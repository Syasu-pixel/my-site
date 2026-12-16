// No report service is configured. Never derive revenue from the browser or local storage.
// A future, independently authorized adapter must verify the owner on the server
// and return only normalized account-wide JPY daily observations in Japan time.
export async function readHistory({signal}){
  signal.throwIfAborted();
  return null;
}
