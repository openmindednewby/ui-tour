const push = jest.fn();
const setParams = jest.fn();
const held = { params: {} };
module.exports = { useRouter: () => ({ push, setParams }), useGlobalSearchParams: () => held.params, routerPush: push, routerSetParams: setParams, held };
