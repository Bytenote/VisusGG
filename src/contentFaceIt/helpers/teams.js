import mem from 'mem';
import { isDevMode } from '../../shared/env';
import { getCurrentUserId } from './user';

export const isPlayerOfMatch = (roomId, teams) =>
    getTeamsInfo(roomId, teams)?.isPlayerOfMatch;

export const canShowMatchStats = (roomId, teams) =>
    isPlayerOfMatch(roomId, teams) || isDevMode();

export const getOpponents = (roomId, teams) =>
    getTeamsInfo(roomId, teams)?.opponents;

export const getOwnTeam = (roomId, teams) =>
    getTeamsInfo(roomId, teams)?.ownTeam;

export const getOwnTeamSide = (roomId, teams) =>
    getTeamsInfo(roomId, teams)?.ownTeamSide;

const getTeamsInfo = mem((_, teams) => {
    const teamsDetails = {
        ownTeam: teams?.faction1?.roster ?? [],
        opponents: teams?.faction2?.roster ?? [],
        isPlayerOfMatch: false,
        ownTeamSide: 0,
    };

    if (isPlayerOfRoster(teams?.faction1?.roster)) {
        teamsDetails.isPlayerOfMatch = true;
    } else if (isPlayerOfRoster(teams?.faction2?.roster)) {
        teamsDetails.ownTeam = teams?.faction2?.roster ?? [];
        teamsDetails.opponents = teams?.faction1?.roster ?? [];
        teamsDetails.isPlayerOfMatch = true;
        teamsDetails.ownTeamSide = 1;
    }

    return teamsDetails;
});

const isPlayerOfRoster = (roster) =>
    roster?.some((player) => player.id === getCurrentUserId());
